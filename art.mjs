// art.mjs — our own drawings for this episode (no artwork copied from anywhere): the Monumento a la Revolución, the shadow
// crane, talking flag-ball characters, the tamale vendor, the hidden toy rooster, evidence, the parade countdown and more.
import { C } from './lib.mjs';

export function makeArt(K) {
  const { rr, circ, ell, poly, paint, stroke, text, slab, rgba, mix, shade, lerp, clamp, ease, TAU, rng } = K;
  const E = (o, draw) => K.el({ in: 'pop', ...o, draw });
  const soft = (ctx, fn, blur = 22, dy = 10, a = 0.35) => { ctx.save(); ctx.shadowColor = `rgba(0,8,30,${a})`; ctx.shadowBlur = blur; ctx.shadowOffsetY = dy; fn(); ctx.restore(); };

  // ======================================================================= MONUMENTO A LA REVOLUCIÓN (3D, three-quarter view)
  // origin = front-centre of the base on the ground, ≈ 630 px tall at s = 1. Faces: front (lit), right side (shade), tops (sky).
  // o.mode: 'night' (red floodlights) | 'day' | 'dawn' | 'sepia' | 'skeleton' (bare steel) ; o.glow lantern 0..1
  const DX = 118, DY = -52;   // depth vector of the square plan (receding to the upper right)
  function monument(ctx, t, o = {}) {
    const mode = o.mode ?? 'night', night = mode === 'night', skel = mode === 'skeleton';
    const PAL_ = { night: ['#f08a6c', '#c24c5c', '#5e2442', '#3a1632'], day: ['#ece0d0', '#cdbba6', '#a8927c', '#7d6a58'], dawn: ['#ffd0a4', '#dca08a', '#94707e', '#5e4a5a'], sepia: ['#ecdcb8', '#d0b88e', '#a08460', '#6e5636'] }[mode] || ['#ece0d0', '#cdbba6', '#a8927c', '#7d6a58'];
    const [c0, c1, c2, c3] = PAL_; const lw = o.lw ?? 2.4, ink = rgba(C.ink, night ? 0.55 : 0.45);
    const P = (x, y, k) => [x + DX * k, y + DY * k];   // point pushed k (0..1) into depth
    const quad = (a, b, c, d) => { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.closePath(); };
    const vgrad = (y0, y1, top, bot) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, top); g.addColorStop(1, bot); return g; };
    const HP = 360, HE = 46, W2 = 205, AW = 96, AH = 292;   // pillar height, entablature, half width, arch half width, arch height
    if (skel) { // bare steel lattice (the abandoned dome skeleton)
      ctx.save(); ctx.strokeStyle = o.steel ?? '#4a5468'; ctx.lineCap = 'round';
      const beam = (a, b, w) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); };
      for (const k of [1, 0]) for (const sx of [-W2, -AW, AW, W2]) beam(P(sx, 0, k), P(sx, -HP - HE, k), k ? 3 : 6);
      for (const sx of [-W2, W2]) for (let y = -30; y > -HP; y -= 48) { beam([sx, y], [sx + (sx < 0 ? 114 : -114), y - 48], 2.5); }
      for (const y of [-HP, -HP - HE]) { beam([-W2, y], [W2, y], 6); beam([W2, y], P(W2, y, 1), 4); beam(P(-W2, y, 1), P(W2, y, 1), 3); }
      const [cx, cy] = P(0, -HP - HE - 30, 0.5); ctx.lineWidth = 3.5;
      for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.ellipse(cx, cy, Math.abs(i) * 150 / 4.4 + 2, 150, 0, Math.PI, 0); ctx.stroke(); }
      for (let k = 1; k < 5; k++) { const yy = cy - 150 * Math.sin(k / 5 * Math.PI / 2), xx = 150 * Math.cos(k / 5 * Math.PI / 2); ctx.beginPath(); ctx.ellipse(cx, yy, xx, xx * 0.2, 0, 0, TAU); ctx.lineWidth = 2.5; ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(cx, cy, 150, 150, 0, Math.PI, 0); ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); return; }
    // floodlit glow + ground contact shadow
    if (night) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(40, -300, 40, 40, -300, 560); rg.addColorStop(0, 'rgba(255,90,60,.30)'); rg.addColorStop(1, 'rgba(255,90,60,0)'); ctx.fillStyle = rg; ctx.fillRect(-620, -900, 1240, 960); ctx.restore(); }
    if (o.shadow !== false) { ctx.save(); ctx.filter = 'blur(14px)'; ctx.beginPath(); ctx.ellipse(50, 6, 330, 46, 0, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill(); ctx.restore(); }
    // ---- right side face (shade): wall with its own arch
    const sideF = () => quad([W2, 0], P(W2, 0, 1), P(W2, -HP, 1), [W2, -HP]);
    sideF(); ctx.fillStyle = vgrad(-HP, 0, c2, shade(c1, -0.25)); ctx.fill();
    ctx.save(); sideF(); ctx.clip(); ctx.beginPath(); const a0 = 0.27, a1 = 0.73;
    ctx.moveTo(...P(W2, 0, a0)); ctx.lineTo(...P(W2, -AH * 0.72, a0)); ctx.quadraticCurveTo(...P(W2, -AH - 10, 0.5), ...P(W2, -AH * 0.72, a1)); ctx.lineTo(...P(W2, 0, a1)); ctx.closePath(); ctx.fillStyle = night ? '#2a0c22' : shade(c3, -0.3); ctx.fill();
    for (let y = -26; y > -HP; y -= 26) { ctx.beginPath(); ctx.moveTo(W2, y); ctx.lineTo(...P(W2, y, 1)); stroke(ctx, rgba('#000000', 0.08), 1.5); } ctx.restore();
    sideF(); stroke(ctx, ink, lw);
    // ---- front face: two pillars + the great arch
    const frontF = () => { ctx.beginPath(); ctx.moveTo(-W2, 0); ctx.lineTo(-W2, -HP); ctx.lineTo(W2, -HP); ctx.lineTo(W2, 0); ctx.lineTo(AW, 0); ctx.lineTo(AW, -AH * 0.7); ctx.quadraticCurveTo(AW, -AH, 0, -AH - 6); ctx.quadraticCurveTo(-AW, -AH, -AW, -AH * 0.7); ctx.lineTo(-AW, 0); ctx.closePath(); };
    // inside of the arch: the far wall and the vault in deep shade, lit from below
    ctx.save(); ctx.beginPath(); ctx.rect(-AW, -AH - 10, AW * 2, AH + 10); ctx.clip(); ctx.fillStyle = vgrad(-AH, 0, night ? '#1e0818' : shade(c3, -0.45), night ? '#6a1e2c' : shade(c2, -0.2)); ctx.fillRect(-AW, -AH - 10, 2 * AW, AH + 10);
    quad([AW, 0], P(AW, 0, 0.35), P(AW, -AH, 0.35), [AW, -AH]); ctx.fillStyle = rgba(c1, 0.35); ctx.fill();   // inner right wall catches light
    if (o.through) o.through(ctx, t); ctx.restore();
    frontF(); ctx.fillStyle = vgrad(-HP, 0, c1, c0); ctx.fill();
    ctx.save(); frontF(); ctx.clip();
    for (let y = -24; y > -HP; y -= 24) { ctx.fillStyle = rgba('#000000', 0.07); ctx.fillRect(-W2, y, 2 * W2, 1.6); }   // stone courses
    for (let r_ = 0, y = -24; y > -HP; y -= 24, r_++) for (let x = -W2 + (r_ % 2) * 30; x < W2; x += 60) { ctx.fillStyle = rgba('#000000', 0.05); ctx.fillRect(x, y, 1.4, 24); }
    for (const sx of [-1, 1]) { const x0 = sx < 0 ? -W2 + 18 : AW + 18; ctx.fillStyle = rgba(c3, 0.22); ctx.fillRect(x0, -HP + 30, 74, 130); ctx.fillStyle = rgba('#ffffff', night ? 0.08 : 0.18); ctx.fillRect(x0, -HP + 30, 74, 6); }   // relief panels
    const fl = ctx.createLinearGradient(-W2, 0, W2, 0); fl.addColorStop(0, rgba('#ffffff', night ? 0.06 : 0.16)); fl.addColorStop(1, rgba('#000000', 0.12)); ctx.fillStyle = fl; ctx.fillRect(-W2, -HP, 2 * W2, HP);
    ctx.restore(); frontF(); stroke(ctx, ink, lw);
    // plinth step
    quad([-W2 - 14, 0], [W2 + 14, 0], [W2 + 14, -16], [-W2 - 14, -16]); ctx.fillStyle = shade(c0, -0.06); ctx.fill(); quad([W2 + 14, 0], P(W2 + 14, 0, 1.06), P(W2 + 14, -16, 1.06), [W2 + 14, -16]); ctx.fillStyle = shade(c2, -0.2); ctx.fill();
    // ---- entablature (front, side, top)
    const ey = -HP, et = -HP - HE;
    quad([-W2 - 10, ey], [W2 + 10, ey], [W2 + 10, et], [-W2 - 10, et]); ctx.fillStyle = vgrad(et, ey, c1, shade(c0, -0.05)); ctx.fill(); stroke(ctx, ink, lw);
    for (let i = 0; i < 11; i++) { ctx.fillStyle = rgba('#000000', 0.09); ctx.fillRect(-W2 + 8 + i * 40, et + 12, 24, 20); }
    quad([W2 + 10, ey], P(W2 + 10, ey, 1.04), P(W2 + 10, et, 1.04), [W2 + 10, et]); ctx.fillStyle = shade(c2, -0.1); ctx.fill(); stroke(ctx, ink, lw);
    quad([-W2 - 10, et], [W2 + 10, et], P(W2 + 10, et, 1.04), P(-W2 - 10, et, 1.04)); ctx.fillStyle = shade(c1, night ? -0.15 : 0.12); ctx.fill(); stroke(ctx, ink, lw);
    // ---- corner sculpture groups (back ones first)
    const group = (x, y, sc, dark) => { ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); const fc = dark ? (night ? '#2a0e24' : '#4a3e36') : (night ? '#46182e' : '#6a5a4e');
      ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(-38, -28); ctx.quadraticCurveTo(-28, -56, -10, -60); ctx.lineTo(-4, -80); ctx.quadraticCurveTo(6, -92, 14, -78); ctx.lineTo(18, -56); ctx.quadraticCurveTo(38, -46, 44, -20); ctx.lineTo(46, 0); ctx.closePath(); ctx.fillStyle = fc; ctx.fill(); circ(ctx, 4, -88, 9); ctx.fill();
      ctx.fillStyle = rgba(c0, night ? 0.45 : 0.3); ctx.fillRect(-38, -24, 10, 22); ctx.fillRect(-12, -56, 6, 30); ctx.restore(); };
    group(...P(-155, et, 1), 0.85, true); group(...P(155, et, 1), 0.85, true); group(-155, et + 2, 1, false); group(155, et + 2, 1, false);
    // ---- drum (cylinder) on the centre of the roof
    const [cx, cy] = P(0, et, 0.5); const dr = 150, dh = 50;
    ctx.beginPath(); ctx.moveTo(cx - dr, cy); ctx.lineTo(cx - dr, cy - dh); ctx.ellipse(cx, cy - dh, dr, dr * 0.2, 0, Math.PI, 0, true); ctx.lineTo(cx + dr, cy); ctx.ellipse(cx, cy, dr, dr * 0.2, 0, 0, Math.PI); ctx.closePath();
    const dg = ctx.createLinearGradient(cx - dr, 0, cx + dr, 0); dg.addColorStop(0, shade(c1, 0.08)); dg.addColorStop(0.45, c1); dg.addColorStop(1, shade(c2, -0.25)); ctx.fillStyle = dg; ctx.fill(); stroke(ctx, ink, lw);
    for (let i = 0; i < 14; i++) { const a = Math.PI * (i + 0.5) / 14, x = cx - Math.cos(a) * dr * 0.92, w = Math.sin(a) * 9 + 2; rr(ctx, x - w / 2, cy - dh + 10 + Math.sin(a) * 6, w, dh - 18, 2); ctx.fillStyle = rgba('#000000', 0.22 + 0.15 * (1 - Math.sin(a))); ctx.fill(); }
    // ---- dome (half ellipsoid)
    const dyb = cy - dh, rx = 140, ry = 134;
    ctx.beginPath(); ctx.ellipse(cx, dyb, rx, ry, 0, Math.PI, 0); ctx.ellipse(cx, dyb, rx, rx * 0.2, 0, 0, Math.PI); ctx.closePath();
    const dmg = ctx.createRadialGradient(cx - 60, dyb - 110, 10, cx, dyb - 40, 200); dmg.addColorStop(0, shade(c0, 0.18)); dmg.addColorStop(0.5, c1); dmg.addColorStop(1, shade(c3, -0.1)); ctx.fillStyle = dmg; ctx.fill();
    ctx.save(); ctx.clip(); for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.ellipse(cx, dyb, Math.abs(i) * rx / 4.6 + 1, ry + 2, 0, Math.PI, 0); stroke(ctx, rgba('#000000', 0.15), 2.2); }
      for (let k = 1; k < 5; k++) { const v = k / 5, yy = dyb - ry * Math.sin(v * Math.PI / 2), xx = rx * Math.cos(v * Math.PI / 2); ctx.beginPath(); ctx.ellipse(cx, yy, xx, xx * 0.2, 0, 0, Math.PI); stroke(ctx, rgba('#000000', 0.1), 2); }
      const rim = ctx.createLinearGradient(cx + rx * 0.4, 0, cx + rx, 0); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, rgba('#000000', 0.25)); ctx.fillStyle = rim; ctx.fillRect(cx, dyb - ry, rx, ry + 30); ctx.restore();
    ctx.beginPath(); ctx.ellipse(cx, dyb, rx, ry, 0, Math.PI, 0); stroke(ctx, ink, lw);
    // ---- copper lantern (linternilla): the detail that tells our dome from Brussels' one
    if (o.lanternOff !== true) {
      const ly = dyb - ry + 6; const cu = mode === 'sepia' ? '#b0905e' : '#d9844a', cuS = shade(cu, -0.35);
      if (night || o.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = ctx.createRadialGradient(cx, ly - 46, 2, cx, ly - 46, 130); lg.addColorStop(0, `rgba(255,200,120,${0.6 * (o.glow ?? 1)})`); lg.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = lg; ctx.fillRect(cx - 140, ly - 180, 280, 280); ctx.restore(); }
      const lw2 = 34, lh = 60; ctx.beginPath(); ctx.moveTo(cx - lw2, ly); ctx.lineTo(cx - lw2, ly - lh); ctx.ellipse(cx, ly - lh, lw2, 7, 0, Math.PI, 0, true); ctx.lineTo(cx + lw2, ly); ctx.ellipse(cx, ly, lw2, 7, 0, 0, Math.PI); ctx.closePath();
      const lg2 = ctx.createLinearGradient(cx - lw2, 0, cx + lw2, 0); lg2.addColorStop(0, shade(cu, 0.3)); lg2.addColorStop(0.5, cu); lg2.addColorStop(1, cuS); ctx.fillStyle = lg2; ctx.fill(); stroke(ctx, ink, 2);
      for (let i = 0; i < 4; i++) { rr(ctx, cx - 24 + i * 13, ly - lh + 12, 7, lh - 24, 3); ctx.fillStyle = night ? '#ffe2a0' : rgba('#000000', 0.3); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(cx, ly - lh, lw2 + 4, 30, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = lg2; ctx.fill(); stroke(ctx, ink, 2);
      ctx.beginPath(); ctx.moveTo(cx, ly - lh - 30); ctx.lineTo(cx, ly - lh - 58); stroke(ctx, cuS, 5); circ(ctx, cx, ly - lh - 60, 6); ctx.fillStyle = cu; ctx.fill();
    }
  }
  const monumentTop = -700;

  /** the hole left by the pulled-out monument: torn plaza stones, soil walls, rebar; o.crypts shows the crypts at the bottom */
  function pits(ctx, t, o = {}) {
    const RX = o.rx ?? 330, RY = o.ry ?? 74, r = rng(o.seed ?? 4);
    ctx.save(); ctx.filter = 'blur(10px)'; ctx.beginPath(); ctx.ellipse(0, 6, RX + 40, RY + 16, 0, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
    const rim = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; const k = 1 + (r() - 0.5) * 0.12; rim.push([Math.cos(a) * RX * k, Math.sin(a) * RY * k]); }
    const rimPath = () => { ctx.beginPath(); rim.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
    rimPath(); const g = ctx.createLinearGradient(0, -RY, 0, RY); g.addColorStop(0, '#05030a'); g.addColorStop(0.45, '#2a1a14'); g.addColorStop(1, '#6a4a32'); ctx.fillStyle = g; ctx.fill();
    ctx.save(); rimPath(); ctx.clip();
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(0, -RY * 0.1 + k * 12, RX * (0.96 - k * 0.06), RY * (0.9 - k * 0.1), 0, Math.PI * 0.05, Math.PI * 0.95); stroke(ctx, rgba(k % 2 ? '#8a6040' : '#3a2416', 0.6), 5); }   // soil strata on the near wall
    if (o.crypts) { for (let i = 0; i < 5; i++) { const x = -160 + i * 80; ctx.save(); ctx.translate(x, -RY * 0.25); slab(ctx, () => rr(ctx, -30, -10, 60, 20, 4), '#c8c0b4', { depth: 4, side: '#7a7268', box: [-30, -10, 60, 20] });
        for (let p = 0; p < 4; p++) { circ(ctx, -14 + p * 9, -14 - (p % 2) * 3, 4.5); ctx.fillStyle = ['#ff4d6d', '#ffd23f', '#ff8a3d', '#f2f2f2'][(i + p) % 4]; ctx.fill(); } ctx.restore(); } }
    ctx.globalAlpha = 0.9; for (let i = 0; i < 7; i++) { const x = -RX * 0.7 + i * RX * 0.24 + (r() - 0.5) * 30; ctx.beginPath(); ctx.moveTo(x, -RY * 0.3); ctx.quadraticCurveTo(x + 10, -RY * 0.7, x + (r() - 0.5) * 50, -RY - 30 - r() * 30); stroke(ctx, '#5a3a2a', 3.5); }   // rebar
    ctx.restore();
    // broken paving slabs around the rim, tilted, with a snow dusting
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 1.0 + r() * 0.25, x = Math.cos(a) * RX * d, y = Math.sin(a) * RY * d, w = 26 + r() * 40, h = 10 + r() * 10;
      ctx.save(); ctx.translate(x, y); ctx.rotate((r() - 0.5) * 0.6); slab(ctx, () => rr(ctx, -w / 2, -h / 2, w, h, 3), o.night ? '#5a4a5a' : '#b8aa9a', { depth: 4, side: o.night ? '#2a2230' : '#7a6e62', box: [-w / 2, -h / 2, w, h] }); if (o.snow !== false) { ctx.fillStyle = 'rgba(240,246,255,.85)'; ctx.fillRect(-w / 2 + 2, -h / 2, w - 4, 3); } ctx.restore(); }
    rimPath(); stroke(ctx, rgba('#120a08', 0.8), 3);
  }

  // ======================================================================= TOWER CRANE (realistic, lit), origin = foot of the mast
  // o: h (mast height), jib (length to the left), hookX, hookY (hook position relative to the origin), slings: [[x,y],…] load points, beret
  function crane(ctx, t, o = {}) {
    const H = o.h ?? 1000, J = o.jib ?? 1000, CJ = 320, hx = o.hookX ?? -700, hy = o.hookY ?? -300, night = o.night !== false;
    const Y = night ? '#d49a1c' : '#f2b221', YS = shade(Y, -0.45), YH = shade(Y, 0.35);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const beam = (a, b, w, c = Y) => { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineWidth = w + 3; ctx.strokeStyle = rgba('#120c04', 0.7); ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); };
    // crawler base with tracks
    rr(ctx, -150, -46, 300, 46, 18); ctx.fillStyle = '#2a2c36'; ctx.fill(); for (let x = -140; x < 140; x += 18) { ctx.fillStyle = '#3e4250'; ctx.fillRect(x + ((t * 40) % 18), -44, 9, 42); }
    rr(ctx, -110, -86, 220, 44, 8); ctx.fillStyle = Y; ctx.fill(); ctx.fillStyle = YS; ctx.fillRect(-110, -54, 220, 12);
    // mast: two chords + K bracing, darker right chord (light from the left / the plaza floodlights)
    const mw = 34; beam([-mw, -86], [-mw, -H], 7, YH); beam([mw, -86], [mw, -H], 7, YS);
    for (let y = -86; y > -H + 40; y -= 56) { beam([-mw, y], [mw, y - 56], 3); beam([mw, y], [-mw, y - 56], 3, YS); beam([-mw, y], [mw, y], 2.5); }
    // slewing ring + cab
    rr(ctx, -54, -H - 10, 108, 24, 6); ctx.fillStyle = '#2a2c36'; ctx.fill();
    rr(ctx, 38, -H + 14, 74, 70, 10); ctx.fillStyle = Y; ctx.fill(); rr(ctx, 46, -H + 22, 58, 34, 6); ctx.fillStyle = night ? '#ffe0a0' : '#9fd0ff'; ctx.fill();
    // jib (to the left): top chord + bottom chord + diagonals; counter-jib with concrete blocks
    const jt = -H - 70, jb = -H - 14; beam([0, jt], [-J, jb - 8], 5); beam([0, jb], [-J, jb], 6, YS);
    for (let x = 0; x > -J + 40; x -= 50) { const yt = jt + (jb - 8 - jt) * (-x / J); beam([x, jb], [x - 50, jt + (jb - 8 - jt) * (-(x - 50) / J)], 2.5); beam([x, yt], [x, jb], 2, YS); }
    beam([0, jt], [CJ, jb - 10], 5); beam([0, jb], [CJ, jb], 6, YS); for (let i = 0; i < 3; i++) { rr(ctx, CJ - 120 + i * 38, jb, 34, 70, 4); ctx.fillStyle = i % 2 ? '#8a8a90' : '#a2a2a8'; ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(CJ - 120 + i * 38, jb + 50, 34, 20); }
    // A-frame + pendant ropes
    beam([-20, jt], [0, -H - 220], 5); beam([20, jt], [0, -H - 220], 5, YS);
    ctx.strokeStyle = 'rgba(30,30,40,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -H - 220); ctx.lineTo(-J * 0.62, jt + (jb - 8 - jt) * 0.62); ctx.moveTo(0, -H - 220); ctx.lineTo(CJ, jb - 10); ctx.stroke();
    if (o.beret) { ctx.save(); ctx.translate(0, -H - 226); ctx.rotate(-0.15); ctx.beginPath(); ctx.ellipse(0, 0, 64, 20, 0, 0, TAU); ctx.fillStyle = '#16182a'; ctx.fill(); ctx.beginPath(); ctx.moveTo(4, -18); ctx.lineTo(8, -40); ctx.lineWidth = 7; ctx.strokeStyle = '#16182a'; ctx.stroke(); ctx.restore(); }
    // trolley, hoist ropes, hook block
    rr(ctx, hx - 30, jb - 2, 60, 20, 5); ctx.fillStyle = '#2a2c36'; ctx.fill();
    ctx.strokeStyle = '#1a1c24'; ctx.lineWidth = 2.6; for (const dx of [-12, -4, 4, 12]) { ctx.beginPath(); ctx.moveTo(hx + dx, jb + 16); ctx.lineTo(hx + dx * 0.6, hy - 26); ctx.stroke(); }
    rr(ctx, hx - 30, hy - 30, 60, 44, 8); const hb = ctx.createLinearGradient(hx - 30, 0, hx + 30, 0); hb.addColorStop(0, '#ffd23f'); hb.addColorStop(1, '#b88a10'); ctx.fillStyle = hb; ctx.fill(); ctx.fillStyle = '#1a1a1a'; for (let i = 0; i < 4; i++) ctx.fillRect(hx - 26 + i * 14, hy - 26, 7, 36);
    ctx.beginPath(); ctx.arc(hx, hy + 34, 16, -Math.PI / 2, Math.PI * 0.85); ctx.lineWidth = 9; ctx.strokeStyle = '#2a2c36'; ctx.stroke();
    if (o.slings) { ctx.lineWidth = 3.2; ctx.strokeStyle = '#2a2420'; for (const [sx, sy] of o.slings) { ctx.beginPath(); ctx.moveTo(hx, hy + 44); ctx.lineTo(sx, sy); ctx.stroke(); } }
    // work floodlight on the trolley + aviation lights
    if (night) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, jb, 0, jb + 900); g.addColorStop(0, 'rgba(255,240,200,.22)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(hx - 20, jb + 14); ctx.lineTo(hx + 20, jb + 14); ctx.lineTo(hx + 260, jb + 900); ctx.lineTo(hx - 260, jb + 900); ctx.closePath(); ctx.fill();
      const bl = (Math.sin(t * 4) + 1) / 2; for (const [x, y] of [[-J + 6, jb - 14], [0, -H - 226], [CJ, jb - 16]]) { const rg = ctx.createRadialGradient(x, y, 0, x, y, 30); rg.addColorStop(0, `rgba(255,50,50,${0.35 + 0.65 * bl})`); rg.addColorStop(1, 'rgba(255,50,50,0)'); ctx.fillStyle = rg; ctx.fillRect(x - 30, y - 30, 60, 60); } ctx.restore(); }
    ctx.restore();
  }

  // ======================================================================= TALKING FLAG BALL (a country off the map)
  // drawn at radius R (unit), expression set, mouth from the voice (S.talkAt). Accessories by country.
  function eyes(ctx, R, ex, t, seed) {
    const blink = ((t + seed * 0.37) % 3.9) < 0.1 ? 0.1 : 1;
    const ex2 = ex;
    for (const sx of [-1, 1]) { const x = sx * R * 0.33, y = -R * 0.12;
      if (ex2 === 'laugh' || ex2 === 'happy') { ctx.beginPath(); ctx.arc(x, y + R * 0.05, R * 0.13, Math.PI * 1.1, Math.PI * 1.9); stroke(ctx, C.ink, R * 0.07); continue; }
      const er = ex2 === 'shock' ? 1.25 : ex2 === 'smug' || ex2 === 'suspicious' && sx > 0 ? 0.7 : 1;
      ell(ctx, x, y, R * 0.15, R * 0.19 * er * blink); ctx.fillStyle = '#ffffff'; ctx.fill(); ell(ctx, x, y, R * 0.15, R * 0.19 * er * blink); stroke(ctx, C.ink, R * 0.035);
      if (blink > 0.5) { ell(ctx, x + R * 0.03, y + R * 0.03, R * 0.08, R * 0.1 * er); ctx.fillStyle = C.ink; ctx.fill(); circ(ctx, x + R * 0.0, y - R * 0.03, R * 0.03); ctx.fillStyle = '#fff'; ctx.fill(); }
      if (ex2 === 'smug' || (ex2 === 'suspicious' && sx > 0)) { ctx.save(); ell(ctx, x, y, R * 0.16, R * 0.2); ctx.clip(); ctx.fillStyle = 'rgba(40,30,60,.85)'; ctx.fillRect(x - R * 0.2, y - R * 0.25, R * 0.4, R * 0.16); ctx.restore(); }
    }
    // brows
    const by = -R * 0.38; ctx.lineCap = 'round';
    const br = { angry: [0.18, -0.12], rage: [0.22, -0.16], sad: [-0.12, 0.1], cry: [-0.12, 0.1], worried: [-0.1, 0.08], nervous: [-0.1, 0.08], shock: [-0.06, -0.06], suspicious: [0.1, -0.1], smug: [0.05, -0.02] }[ex2];
    if (br) for (const sx of [-1, 1]) { const tilt = (ex2 === 'suspicious' ? (sx > 0 ? -0.14 : 0.12) : br[0]) * R; ctx.beginPath(); ctx.moveTo(sx * R * 0.18, by + tilt * 0.5 + br[1] * R); ctx.lineTo(sx * R * 0.48, by - tilt * 0.5 + br[1] * R); stroke(ctx, C.ink, R * 0.07); }
  }
  function mouth(ctx, R, ex, talk, speaking = 0) {
    const y = R * 0.36, a = clamp(talk);
    if (speaking > 0.25) { // talking: the mouth follows the voice (opens and closes), whatever the emotion
      if (a < 0.07) { ctx.beginPath(); const sad = ex === 'sad' || ex === 'cry' || ex === 'angry';
        if (sad) { ctx.moveTo(-R * 0.17, y + R * 0.04); ctx.quadraticCurveTo(0, y - R * 0.05, R * 0.17, y + R * 0.04); } else { ctx.moveTo(-R * 0.18, y - R * 0.02); ctx.quadraticCurveTo(0, y + R * 0.08, R * 0.18, y - R * 0.02); }
        stroke(ctx, C.ink, R * 0.06); return; }
      const h = R * 0.03 + a * R * 0.2, w = R * 0.15 + a * R * 0.06;
      ctx.beginPath(); if (ex === 'happy' || ex === 'laugh') { ctx.moveTo(-w * 1.1, y - h * 0.4); ctx.quadraticCurveTo(0, y + h * 1.7, w * 1.1, y - h * 0.4); ctx.closePath(); } else ctx.ellipse(0, y + h * 0.2, w, h, 0, 0, TAU);
      ctx.fillStyle = '#5a1020'; ctx.fill(); stroke(ctx, C.ink, R * 0.045);
      ctx.save(); ctx.clip(); ell(ctx, 0, y + h * 1.0, w * 0.7, h * 0.5); ctx.fillStyle = '#ff6a7a'; ctx.fill(); ctx.restore(); return; }
    if (a > 0.06 || ex === 'shock' || ex === 'happy' || ex === 'laugh') {
      const h = ex === 'shock' ? R * 0.2 + a * R * 0.08 : R * 0.05 + a * R * 0.22, w = ex === 'shock' ? R * 0.14 : R * 0.2 + a * R * 0.04;
      ctx.beginPath(); if (ex === 'happy' || ex === 'laugh') { ctx.moveTo(-w * 1.2, y - h * 0.3); ctx.quadraticCurveTo(0, y + h * 1.6 + R * 0.08, w * 1.2, y - h * 0.3); ctx.closePath(); } else ctx.ellipse(0, y, w, h, 0, 0, TAU);
      ctx.fillStyle = '#5a1020'; ctx.fill(); stroke(ctx, C.ink, R * 0.045);
      ctx.save(); ctx.clip(); ell(ctx, 0, y + h * 0.8, w * 0.7, h * 0.5); ctx.fillStyle = '#ff6a7a'; ctx.fill(); ctx.restore(); return; }
    ctx.beginPath(); const sad = ex === 'sad' || ex === 'cry' || ex === 'angry' || ex === 'worried';
    if (ex === 'smug') { ctx.moveTo(-R * 0.16, y); ctx.quadraticCurveTo(R * 0.05, y + R * 0.08, R * 0.22, y - R * 0.08); }
    else if (ex === 'nervous') { ctx.moveTo(-R * 0.2, y); for (let i = 1; i <= 4; i++) ctx.lineTo(-R * 0.2 + i * R * 0.1, y + (i % 2 ? -1 : 1) * R * 0.04); }
    else if (sad) { ctx.moveTo(-R * 0.2, y + R * 0.06); ctx.quadraticCurveTo(0, y - R * 0.1, R * 0.2, y + R * 0.06); }
    else { ctx.moveTo(-R * 0.22, y - R * 0.04); ctx.quadraticCurveTo(0, y + R * 0.14, R * 0.22, y - R * 0.04); }
    stroke(ctx, C.ink, R * 0.06);
  }
  function accessory(ctx, R, code, t, part) {
    const hatTop = (fill, fn) => { ctx.save(); ctx.translate(0, -R * 0.82); fn(); ctx.restore(); };
    if (code === 'MEX' && part === 'top') { // sombrero
      ctx.save(); ctx.translate(0, -R * 0.82); ctx.rotate(-0.08); ell(ctx, 0, 0, R * 1.25, R * 0.22); ctx.fillStyle = '#e8c26a'; ctx.fill(); stroke(ctx, C.ink, R * 0.04);
      ctx.beginPath(); ctx.moveTo(-R * 0.45, 0); ctx.quadraticCurveTo(-R * 0.4, -R * 0.7, 0, -R * 0.72); ctx.quadraticCurveTo(R * 0.4, -R * 0.7, R * 0.45, 0); ctx.closePath(); ctx.fillStyle = '#f0cf7a'; ctx.fill(); stroke(ctx, C.ink, R * 0.04);
      ctx.fillStyle = '#c8102e'; ctx.fillRect(-R * 0.44, -R * 0.18, R * 0.88, R * 0.12); ctx.fillStyle = '#0b8a4a'; for (let i = 0; i < 5; i++) { circ(ctx, -R * 0.32 + i * R * 0.16, -R * 0.12, R * 0.035); ctx.fill(); } ctx.restore(); }
    if (code === 'FRA' && part === 'top') { ctx.save(); ctx.translate(R * 0.12, -R * 0.86); ctx.rotate(-0.25); ell(ctx, 0, 0, R * 0.62, R * 0.2); ctx.fillStyle = '#1a1d2e'; ctx.fill(); ctx.beginPath(); ctx.moveTo(0, -R * 0.18); ctx.lineTo(R * 0.03, -R * 0.34); stroke(ctx, '#1a1d2e', R * 0.07); ctx.restore(); }
    if (code === 'USA' && part === 'top') { // cowboy hat
      ctx.save(); ctx.translate(0, -R * 0.8); ctx.rotate(-0.06);
      ctx.beginPath(); ctx.moveTo(-R * 1.15, -R * 0.12); ctx.quadraticCurveTo(-R * 0.9, R * 0.22, 0, R * 0.16); ctx.quadraticCurveTo(R * 0.9, R * 0.22, R * 1.15, -R * 0.12); ctx.quadraticCurveTo(R * 0.8, R * 0.06, 0, R * 0.04); ctx.quadraticCurveTo(-R * 0.8, R * 0.06, -R * 1.15, -R * 0.12); ctx.closePath();
      let g = ctx.createLinearGradient(0, -R * 0.2, 0, R * 0.2); g.addColorStop(0, '#a8743e'); g.addColorStop(1, '#6a4320'); ctx.fillStyle = g; ctx.fill(); stroke(ctx, C.ink, R * 0.04);
      ctx.beginPath(); ctx.moveTo(-R * 0.5, R * 0.06); ctx.quadraticCurveTo(-R * 0.56, -R * 0.5, -R * 0.3, -R * 0.62); ctx.quadraticCurveTo(0, -R * 0.48, R * 0.3, -R * 0.62); ctx.quadraticCurveTo(R * 0.56, -R * 0.5, R * 0.5, R * 0.06); ctx.closePath();
      g = ctx.createLinearGradient(-R * 0.5, 0, R * 0.5, 0); g.addColorStop(0, '#8a5a2e'); g.addColorStop(0.4, '#c08a50'); g.addColorStop(1, '#7a4c24'); ctx.fillStyle = g; ctx.fill(); stroke(ctx, C.ink, R * 0.04);
      ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.moveTo(-R * 0.52, -R * 0.06); ctx.quadraticCurveTo(0, R * 0.02, R * 0.52, -R * 0.06); ctx.lineTo(R * 0.51, -R * 0.16); ctx.quadraticCurveTo(0, -R * 0.08, -R * 0.51, -R * 0.16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8c84a'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? R * 0.035 : R * 0.08; ctx.lineTo(Math.cos(a) * rr2, -R * 0.11 + Math.sin(a) * rr2); } ctx.closePath(); ctx.fill(); ctx.restore(); }
    if (code === 'EGY' && part === 'front') { // mummy bandages, only the eyes show
      ctx.save(); circ(ctx, 0, 0, R * 0.99); ctx.clip();
      for (let k = -6; k <= 6; k++) { const y = k * R * 0.17, rot = (k % 2 ? 0.1 : -0.08); ctx.save(); ctx.translate(0, y); ctx.rotate(rot); if (Math.abs(y + R * 0.12) < R * 0.13 || Math.abs(y - R * 0.36) < R * 0.1) { ctx.restore(); continue; }
        const g = ctx.createLinearGradient(0, -R * 0.1, 0, R * 0.1); g.addColorStop(0, '#f2e8d0'); g.addColorStop(0.5, '#e0d2b0'); g.addColorStop(1, '#b8a680'); ctx.fillStyle = g; ctx.fillRect(-R * 1.1, -R * 0.1, R * 2.2, R * 0.19); ctx.strokeStyle = 'rgba(90,70,40,.45)'; ctx.lineWidth = R * 0.012; ctx.strokeRect(-R * 1.1, -R * 0.1, R * 2.2, R * 0.19); ctx.restore(); }
      ctx.restore(); }
    if (code === 'JPN' && part === 'front') { ctx.save(); ctx.translate(R * 0.05, R * 0.95); rr(ctx, -R * 0.42, -R * 0.24, R * 0.84, R * 0.5, R * 0.08); ctx.fillStyle = '#2a2d3a'; ctx.fill(); stroke(ctx, C.ink, R * 0.035); circ(ctx, 0, R * 0.02, R * 0.17); ctx.fillStyle = '#5a7aa8'; ctx.fill(); stroke(ctx, '#11131c', R * 0.04); circ(ctx, -R * 0.04, -R * 0.03, R * 0.05); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(-R * 0.6, R * 0.5); ctx.quadraticCurveTo(-R * 0.4, R * 0.9, -R * 0.3, R * 0.85); ctx.moveTo(R * 0.6, R * 0.5); ctx.quadraticCurveTo(R * 0.45, R * 0.9, R * 0.35, R * 0.85); stroke(ctx, '#2a2d3a', R * 0.05); }
    if (code === 'GBR' && part === 'front') { ctx.save(); ctx.translate(R * 0.95, R * 0.45); rr(ctx, -R * 0.2, -R * 0.2, R * 0.4, R * 0.36, R * 0.06); ctx.fillStyle = '#f4f4f4'; ctx.fill(); stroke(ctx, C.ink, R * 0.035); ctx.beginPath(); ctx.arc(R * 0.22, -R * 0.02, R * 0.1, -1.2, 1.2); stroke(ctx, C.ink, R * 0.04); ell(ctx, 0, -R * 0.2, R * 0.2, R * 0.05); ctx.fillStyle = '#a0522d'; ctx.fill(); ctx.restore(); }
    if (code === 'GBR' && part === 'top') { ctx.save(); ctx.translate(0, -R * 0.78); ell(ctx, 0, 0, R * 0.7, R * 0.12); ctx.fillStyle = '#16182a'; ctx.fill(); rr(ctx, -R * 0.42, -R * 0.75, R * 0.84, R * 0.75, R * 0.06); ctx.fill(); ctx.fillStyle = '#c8102e'; ctx.fillRect(-R * 0.42, -R * 0.2, R * 0.84, R * 0.1); ctx.restore(); }
    if (code === 'ESP' && part === 'front') { ctx.save(); ctx.translate(-R * 0.9, R * 0.4); ctx.rotate(-0.4); for (let k = -4; k <= 4; k++) { ctx.save(); ctx.rotate(k * 0.16); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-R * 0.07, -R * 0.55); ctx.lineTo(R * 0.07, -R * 0.55); ctx.closePath(); ctx.fillStyle = k % 2 ? '#c8102e' : '#ffcd00'; ctx.fill(); stroke(ctx, C.ink, R * 0.02); ctx.restore(); } ctx.restore(); }
    if (code === 'RUS' && part === 'top') { ctx.save(); ctx.translate(0, -R * 0.8); rr(ctx, -R * 0.62, -R * 0.42, R * 1.24, R * 0.5, R * 0.2); ctx.fillStyle = '#6a4a32'; ctx.fill(); stroke(ctx, C.ink, R * 0.04); rr(ctx, -R * 0.68, -R * 0.02, R * 1.36, R * 0.2, R * 0.1); ctx.fillStyle = '#8a6a50'; ctx.fill(); stroke(ctx, C.ink, R * 0.035); circ(ctx, 0, -R * 0.2, R * 0.08); ctx.fillStyle = '#d8b040'; ctx.fill(); ctx.restore(); }
    if (code === 'CAN' && part === 'top') { ctx.save(); ctx.translate(0, -R * 0.62); ctx.beginPath(); ctx.ellipse(0, 0, R * 0.82, R * 0.55, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#d52b1e'; ctx.fill(); stroke(ctx, C.ink, R * 0.04); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-R * 0.1, -R * 0.52, R * 0.2, R * 0.5); ctx.restore(); }
    if (code === 'AUS' && part === 'top') { ctx.save(); ctx.translate(0, -R * 0.84); ctx.rotate(0.08); ell(ctx, 0, 0, R * 1.1, R * 0.2); ctx.fillStyle = '#8a5a2e'; ctx.fill(); stroke(ctx, C.ink, R * 0.04); ctx.beginPath(); ctx.ellipse(0, -R * 0.04, R * 0.5, R * 0.42, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#9a6a3a'; ctx.fill(); stroke(ctx, C.ink, R * 0.04); ctx.fillStyle = '#3a2410'; ctx.fillRect(-R * 0.5, -R * 0.12, R * 1.0, R * 0.08); ctx.restore(); }
    if (code === 'IND' && part === 'front') { // marigold garland
      ctx.save(); for (let k = 0; k <= 16; k++) { const a = Math.PI * 0.12 + k / 16 * Math.PI * 0.76; const x = Math.cos(a) * R * 0.82, y = R * 0.35 + Math.sin(a) * R * 0.62; circ(ctx, x, y, R * 0.1); ctx.fillStyle = k % 3 ? '#ff8a00' : '#ffc400'; ctx.fill(); stroke(ctx, '#a04a00', R * 0.02); } ctx.restore(); }
    if (code === 'THA' && part === 'top') { ctx.save(); ctx.translate(0, -R * 0.86); poly(ctx, [[-R * 0.36, R * 0.08], [-R * 0.22, -R * 0.3], [0, -R * 0.62], [R * 0.22, -R * 0.3], [R * 0.36, R * 0.08]]); ctx.fillStyle = '#e8b84a'; ctx.fill(); stroke(ctx, C.ink, R * 0.035); ctx.restore(); }
    if (code === 'BRA' && part === 'front') { ctx.save(); ctx.translate(R * 0.9, R * 0.5); rr(ctx, -R * 0.22, -R * 0.26, R * 0.44, R * 0.5, R * 0.04); ctx.fillStyle = '#e8323c'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); ctx.fillStyle = '#fff'; for (let k = 0; k < 3; k++) ctx.fillRect(-R * 0.15 + k * R * 0.12, -R * 0.26, R * 0.06, R * 0.5); for (let k = 0; k < 5; k++) { circ(ctx, -R * 0.16 + k * R * 0.08, -R * 0.3 - (k % 2) * R * 0.05, R * 0.07); ctx.fillStyle = '#fff6d8'; ctx.fill(); } ctx.restore(); }
    if (code === 'KOR' && part === 'front') { ctx.save(); ctx.translate(R * 0.85, R * 0.35); ctx.rotate(0.5); rr(ctx, -R * 0.06, -R * 0.1, R * 0.12, R * 0.5, R * 0.04); ctx.fillStyle = '#2a2d3a'; ctx.fill(); circ(ctx, 0, -R * 0.16, R * 0.13); ctx.fillStyle = '#c9ced8'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); ctx.restore(); }
    if (code === 'PHL' && part === 'front') { ctx.save(); ctx.translate(-R * 0.85, R * 0.35); ctx.rotate(-0.5); rr(ctx, -R * 0.06, -R * 0.1, R * 0.12, R * 0.5, R * 0.04); ctx.fillStyle = '#ffd23f'; ctx.fill(); circ(ctx, 0, -R * 0.16, R * 0.13); ctx.fillStyle = '#c9ced8'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); ctx.restore(); }
  }
  function ball(ctx, t, code, o = {}, talk = 0) {
    const R = o.r ?? 80, ex = o.expr ?? 'smile', seed = o.seed ?? 1;
    // contact shadow
    ctx.save(); ctx.filter = 'blur(6px)'; ell(ctx, 0, R * 0.98, R * 0.8, R * 0.14); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
    const sq = 1 + talk * 0.04; ctx.save(); ctx.scale(1 / Math.sqrt(sq), sq);
    soft(ctx, () => { circ(ctx, 0, 0, R); ctx.fillStyle = '#223'; ctx.fill(); }, 18, 8, 0.4);
    K.flagBadge(ctx, code, 0, 0, R, { lw: R * 0.05 });
    // glossy shading
    const sh = ctx.createRadialGradient(-R * 0.38, -R * 0.45, R * 0.05, 0, 0, R * 1.05); sh.addColorStop(0, 'rgba(255,255,255,.5)'); sh.addColorStop(0.35, 'rgba(255,255,255,.06)'); sh.addColorStop(0.75, 'rgba(0,10,40,0)'); sh.addColorStop(1, 'rgba(0,10,40,.4)'); circ(ctx, 0, 0, R); ctx.fillStyle = sh; ctx.fill();
    circ(ctx, 0, 0, R); stroke(ctx, C.ink, R * 0.05);
    accessory(ctx, R, code, t, 'back');
    // face plate for readability on busy flags
    eyes(ctx, R, ex, t, seed); mouth(ctx, R, ex, talk, o.speaking ?? 0);
    if (ex === 'cry' || ex === 'sad') { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * R * 0.33, R * 0.06); ctx.quadraticCurveTo(sx * R * 0.4, R * 0.3, sx * R * 0.36, R * 0.42 + ((t * 0.8) % 1) * R * 0.2); stroke(ctx, 'rgba(120,200,255,.9)', R * 0.07); } }
    if (ex === 'nervous') { ctx.beginPath(); ctx.moveTo(R * 0.62, -R * 0.5); ctx.quadraticCurveTo(R * 0.76, -R * 0.28, R * 0.64, -R * 0.2); ctx.quadraticCurveTo(R * 0.52, -R * 0.28, R * 0.62, -R * 0.5); ctx.fillStyle = '#9fd8ff'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); }
    accessory(ctx, R, code, t, 'face'); accessory(ctx, R, code, t, 'top'); accessory(ctx, R, code, t, 'front');
    if (o.prop) o.prop(ctx, R, t);
    ctx.restore();
  }
  const exprAt = (o, t) => { let ex = o.expr ?? 'smile'; for (const a of o._acts || []) if (t >= a.t) ex = a.expr ?? ex; return ex; };
  /** a country character off the map: K.el with lip-sync; o: { code, r, expr, acts, name: true|false|'top', hopOnTalk } */
  function Ball(code, o = {}) {
    const key = o.key ?? code;
    return E({ h: (o.r ?? 80) * 2.2, in: o.in ?? 'arrive', character: true, ...o, x: o.x, y: Math.min(o.y, 898),
      onBake: (me, S, T) => { me._acts2 = (o.acts || []).map(a => ({ ...a, t: T(a.t) })).sort((a, b) => a.t - b.t); } },
      (ctx, t, me, st, S) => {
        const R = o.r ?? 80; const talk = S?.talkAt ? S.talkAt(t, key) : 0; const ex = exprAt({ expr: o.expr, _acts: me._acts2 }, t);
        let speaking = 0; if (S?.talkAt) for (let k = 0; k < 8; k++) speaking = Math.max(speaking, S.talkAt(t - k * 0.08, key) > 0.03 ? 1 - k / 10 : 0);
        const hop = speaking > 0 ? Math.abs(Math.sin(t * 7)) * R * 0.06 * speaking : 0;
        const bob = Math.sin(t * 2 + (o.seed ?? 1)) * R * 0.03;
        ctx.save(); ctx.translate(0, -R - hop + bob); if (o.flip) ctx.scale(-1, 1);
        ball(ctx, t, code, { r: R, expr: ex, seed: o.seed ?? code.charCodeAt(0), prop: o.prop, speaking }, talk); ctx.restore();
        // name tag while speaking (or always when o.name === 'always')
        const na = o.name === 'always' ? 1 : o.name === false ? 0 : clamp(speaking * 1.6);
        if (na > 0.02) { const nm = o.label ?? K.country(code).es; ctx.save(); ctx.globalAlpha *= na; const y = o.nameY ?? (-2 * R - R * 0.75 - (code === 'MEX' ? R * 0.55 : 0)); const w = K.measure(ctx, nm, 30) + 34;
          slab(ctx, () => rr(ctx, -w / 2, y - 22, w, 44, 22), '#ffffff', { depth: 4, box: [-w / 2, y - 22, w, 44] }); text(ctx, nm, 0, y + 1, { size: 30, color: C.navy, ow: 0, shadow: 0 }); ctx.restore(); }
      });
  }

  // ======================================================================= TAMALERO (street vendor on a bike), origin = ground
  function tamalero(ctx, t, o = {}, talk = 0) {
    // a real cargo bike + rider: IK legs on rotating cranks (knees bend), arms to the bars, lean, cap, moustache, apron
    const ped = o.ride ? t * 5.2 : 0.6, f = o.flip ? -1 : 1; ctx.save(); ctx.scale(f, 1); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.save(); ctx.filter = 'blur(6px)'; ell(ctx, 0, 4, 250, 16); ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.fill(); ctx.restore();
    const ik = (hx, hy, fx, fy, L1, L2, dir) => { const dx = fx - hx, dy = fy - hy, d = Math.min(L1 + L2 - 0.5, Math.hypot(dx, dy)); const a0 = Math.atan2(dy, dx), ca = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d); const a = a0 + dir * Math.acos(clamp(ca, -1, 1)); return [hx + Math.cos(a) * L1, hy + Math.sin(a) * L1]; };
    const limb = (a, b, c, w, col, dark) => { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineWidth = w + 5; ctx.strokeStyle = '#141826'; ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = dark ? shade(col, -0.3) : col; ctx.stroke(); };
    const RW = [-158, -64], FW = [158, -64], WR = 62, BB = [-6, -78], SEAT = [-66, -196], HEAD = [112, -192], BAR = [128, -232], GRIP = [150, -226], HIP = [-62, -214];
    const wheel = ([x, y]) => { circ(ctx, x, y, WR); stroke(ctx, '#1b1e28', 13); circ(ctx, x, y, WR - 7); stroke(ctx, '#9aa2b2', 3);
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU + ped * 0.9; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (WR - 8), y + Math.sin(a) * (WR - 8)); stroke(ctx, 'rgba(210,215,225,.75)', 1.4); }
      circ(ctx, x, y, 9); ctx.fillStyle = '#c9ced8'; ctx.fill(); stroke(ctx, '#3a3f4c', 2); };
    const crank = s => [BB[0] + Math.cos(ped + s) * 34, BB[1] + Math.sin(ped + s) * 34];
    const pF = crank(0), pB = crank(Math.PI);
    // far leg (behind the frame)
    const kB = ik(...HIP, ...pB, 96, 98, -1); limb(HIP, kB, pB, 24, '#34456a', true); ell(ctx, pB[0] + 10, pB[1] + 2, 20, 8); ctx.fillStyle = '#1a1410'; ctx.fill();
    wheel(RW); wheel(FW);
    // frame: chain stays, seat tube, down tube, top tube, fork, rear rack
    const tube = (a, b, w = 11, c = '#2f7bd6') => { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineWidth = w + 4; ctx.strokeStyle = '#13213c'; ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); ctx.lineWidth = w * 0.3; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(a[0], a[1] - w * 0.25); ctx.lineTo(b[0], b[1] - w * 0.25); ctx.stroke(); };
    tube(RW, BB, 8); tube(RW, [-72, -170], 8); tube(BB, [-70, -176]); tube(BB, HEAD, 12); tube([-70, -172], [108, -178], 10); tube(HEAD, FW, 9, '#2a6cc0'); tube(HEAD, BAR, 8, '#3a3f4c');
    ctx.beginPath(); ctx.moveTo(...BAR); ctx.quadraticCurveTo(BAR[0] + 18, BAR[1] - 6, GRIP[0], GRIP[1]); ctx.lineWidth = 7; ctx.strokeStyle = '#2a2e3a'; ctx.stroke(); rr(ctx, GRIP[0] - 4, GRIP[1] - 6, 22, 12, 6); ctx.fillStyle = '#111'; ctx.fill();
    tube([-70, -176], SEAT, 7, '#9aa2b2'); ctx.beginPath(); ctx.moveTo(SEAT[0] - 32, SEAT[1] - 4); ctx.quadraticCurveTo(SEAT[0], SEAT[1] - 18, SEAT[0] + 26, SEAT[1] - 4); ctx.lineTo(SEAT[0] - 32, SEAT[1] + 4); ctx.closePath(); ctx.fillStyle = '#1d1f26'; ctx.fill();
    tube([-226, -150], [-96, -150], 6, '#3a3f4c'); tube([-226, -150], RW, 5, '#3a3f4c');
    // chain ring + chain
    circ(ctx, ...BB, 20); ctx.fillStyle = '#3a3f4c'; ctx.fill(); stroke(ctx, '#151820', 3); ctx.beginPath(); ctx.moveTo(BB[0], BB[1] - 20); ctx.lineTo(RW[0], RW[1] - 10); ctx.moveTo(BB[0], BB[1] + 20); ctx.lineTo(RW[0], RW[1] + 10); stroke(ctx, '#20232c', 3);
    // the tamale basket on the rear rack: wicker crate, steaming steel pot with lid
    rr(ctx, -246, -238, 150, 88, 10); const wk = ctx.createLinearGradient(0, -238, 0, -150); wk.addColorStop(0, '#d8a861'); wk.addColorStop(1, '#a8743a'); ctx.fillStyle = wk; ctx.fill(); stroke(ctx, '#4a2e14', 3.5);
    ctx.strokeStyle = 'rgba(80,45,15,.45)'; ctx.lineWidth = 3; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-242, -222 + k * 20); ctx.lineTo(-100, -222 + k * 20); ctx.stroke(); } for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.moveTo(-232 + k * 22, -236); ctx.lineTo(-232 + k * 22, -152); ctx.stroke(); }
    rr(ctx, -232, -318, 122, 82, 14); const pg = ctx.createLinearGradient(-232, 0, -110, 0); pg.addColorStop(0, '#f2f5fa'); pg.addColorStop(0.45, '#b9c2d0'); pg.addColorStop(1, '#6e7888'); ctx.fillStyle = pg; ctx.fill(); stroke(ctx, '#2a303c', 3);
    ell(ctx, -171, -318, 66, 13); ctx.fillStyle = '#c9d0dc'; ctx.fill(); stroke(ctx, '#2a303c', 3); rr(ctx, -180, -340, 18, 14, 5); ctx.fillStyle = '#2a303c'; ctx.fill();
    K.drawSteam?.(ctx, -171, -344, t, 0.8, 10, 3);
    // rider: torso leaning to the bars, apron, near arm with elbow, head
    const SH = [6, -338]; const torso = () => { ctx.beginPath(); ctx.moveTo(HIP[0] - 30, HIP[1] + 8); ctx.quadraticCurveTo(HIP[0] - 40, -300, SH[0] - 30, SH[1] - 6); ctx.quadraticCurveTo(SH[0] + 10, SH[1] - 18, SH[0] + 34, SH[1] + 6); ctx.quadraticCurveTo(SH[0] + 30, -270, HIP[0] + 42, HIP[1] + 4); ctx.closePath(); };
    torso(); const tg = ctx.createLinearGradient(-90, 0, 50, 0); tg.addColorStop(0, '#b8382c'); tg.addColorStop(1, '#ea5a46'); ctx.fillStyle = tg; ctx.fill(); stroke(ctx, '#2a1210', 4);
    ctx.beginPath(); ctx.moveTo(-60, -312); ctx.quadraticCurveTo(-18, -318, 18, -306); ctx.quadraticCurveTo(26, -256, -6, -206); ctx.lineTo(-86, -206); ctx.quadraticCurveTo(-84, -270, -60, -312); ctx.closePath(); ctx.fillStyle = '#f6f2ea'; ctx.fill(); stroke(ctx, '#5a5048', 2.5);
    // near leg (in front of the frame)
    const kF = ik(...HIP, ...pF, 96, 98, -1); limb(HIP, kF, pF, 26, '#3d5080', false); ell(ctx, pF[0] + 12, pF[1] + 2, 22, 9); ctx.fillStyle = '#20160f'; ctx.fill(); stroke(ctx, '#0d0a08', 2);
    // near arm: shoulder → elbow → grip, sleeve and hand
    const EL = ik(...SH, GRIP[0] - 4, GRIP[1] + 2, 78, 80, 1); limb(SH, EL, [GRIP[0] - 4, GRIP[1] + 2], 20, '#e24a3a', false); circ(ctx, GRIP[0] + 2, GRIP[1] + 1, 11); ctx.fillStyle = '#c48656'; ctx.fill(); stroke(ctx, '#3a2010', 2.5);
    // head: neck, face, ear, nose, eyes, moustache, cap
    const HX = 36, HY = -392; rr(ctx, HX - 18, HY + 28, 28, 30, 8); ctx.fillStyle = '#b07648'; ctx.fill();
    ell(ctx, HX, HY, 42, 46); const fg = ctx.createRadialGradient(HX + 14, HY - 12, 6, HX, HY, 50); fg.addColorStop(0, '#dca070'); fg.addColorStop(1, '#a86c40'); ctx.fillStyle = fg; ctx.fill(); stroke(ctx, '#3a2010', 3.5);
    ell(ctx, HX - 26, HY + 2, 9, 13); ctx.fillStyle = '#b97a4c'; ctx.fill(); stroke(ctx, '#3a2010', 2.5);
    ctx.beginPath(); ctx.moveTo(HX + 38, HY - 4); ctx.quadraticCurveTo(HX + 54, HY + 8, HX + 38, HY + 14); ctx.fillStyle = '#c98858'; ctx.fill(); stroke(ctx, '#3a2010', 2.5);
    for (const ex_ of [HX + 10, HX + 30]) { ell(ctx, ex_, HY - 8, 4.5, 6); ctx.fillStyle = '#1a1410'; ctx.fill(); } ctx.beginPath(); ctx.moveTo(HX + 2, HY - 20); ctx.lineTo(HX + 18, HY - 22); ctx.moveTo(HX + 24, HY - 22); ctx.lineTo(HX + 38, HY - 19); stroke(ctx, '#2a1a10', 4);
    if (talk > 0.05) { ell(ctx, HX + 26, HY + 26, 8, 3 + talk * 9); ctx.fillStyle = '#5a1020'; ctx.fill(); } else { ctx.beginPath(); ctx.moveTo(HX + 18, HY + 26); ctx.lineTo(HX + 34, HY + 25); stroke(ctx, '#3a1a10', 3); }
    ctx.beginPath(); ctx.moveTo(HX + 8, HY + 18); ctx.quadraticCurveTo(HX + 28, HY + 8, HX + 48, HY + 18); ctx.quadraticCurveTo(HX + 28, HY + 28, HX + 8, HY + 18); ctx.fillStyle = '#2e1c10'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(HX - 42, HY - 18); ctx.quadraticCurveTo(HX - 36, HY - 58, HX + 4, HY - 56); ctx.quadraticCurveTo(HX + 40, HY - 54, HX + 42, HY - 22); ctx.closePath(); const cg = ctx.createLinearGradient(0, HY - 58, 0, HY - 18); cg.addColorStop(0, '#2b8a4c'); cg.addColorStop(1, '#17532c'); ctx.fillStyle = cg; ctx.fill(); stroke(ctx, '#0e2a18', 3);
    ctx.beginPath(); ctx.moveTo(HX + 30, HY - 24); ctx.quadraticCurveTo(HX + 66, HY - 26, HX + 80, HY - 16); ctx.quadraticCurveTo(HX + 60, HY - 12, HX + 30, HY - 16); ctx.closePath(); ctx.fillStyle = '#145028'; ctx.fill(); stroke(ctx, '#0e2a18', 2.5);
    ctx.restore();
  }
  function Tamalero(o = {}) { return E({ h: 440, in: 'arrive', character: true, ...o }, (ctx, t, me, st, S) => { const talk = S?.talkAt ? S.talkAt(t, 'tamalero') : 0; tamalero(ctx, t, o, talk);
    let sp = 0; if (S?.talkAt) for (let k = 0; k < 8; k++) sp = Math.max(sp, S.talkAt(t - k * 0.08, 'tamalero') > 0.03 ? 1 - k / 10 : 0);
    if (sp > 0.05 && o.name !== false) { ctx.save(); ctx.globalAlpha *= clamp(sp * 1.6); const w = 230; slab(ctx, () => rr(ctx, -w / 2 - 26, -520, w, 44, 22), '#ffffff', { depth: 4, box: [-w / 2 - 26, -520, w, 44] }); text(ctx, 'TAMALERO', -26, -497, { size: 30, color: C.navy, ow: 0, shadow: 0 }); ctx.restore(); } }); }

  // ======================================================================= GALLITO (hidden toy rooster), origin = feet, ≈ 70 tall
  function rooster(ctx, t, o = {}) {
    // realistic white rooster with volume: shaded white plumage, sickle tail feathers, layered wing, red comb and wattles
    ctx.save(); if (o.flip) ctx.scale(-1, 1);
    const OL = 'rgba(70,62,72,.85)', rg = (x, y, r, a, b) => { const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    // contact shadow
    ctx.save(); ctx.globalAlpha *= 0.28; ell(ctx, 0, 1, 26, 4); ctx.fillStyle = '#1a1420'; ctx.fill(); ctx.restore();
    // sickle tail: long arched feathers, white with cool grey shading
    const sw = Math.sin(t * 2.1) * 0.04;
    for (const [a, L, w, c] of [[-1.25, 40, 7, '#d9dbe4'], [-1.0, 46, 8, '#eceef4'], [-0.72, 44, 8, '#f7f8fc'], [-0.45, 36, 7, '#ffffff'], [-0.2, 28, 6, '#f1f2f7']]) {
      ctx.save(); ctx.translate(-14, -36); ctx.rotate(a + sw); ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-w, -L * 0.5, -w * 0.4, -L * 0.95, w * 0.8, -L); ctx.bezierCurveTo(w * 0.6, -L * 0.6, w * 0.9, -L * 0.25, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, -L); g.addColorStop(0, '#c9ccd8'); g.addColorStop(0.5, c); g.addColorStop(1, '#ffffff'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = OL; ctx.stroke(); ctx.restore(); }
    // legs: scaly yellow with toes and spur
    ctx.lineCap = 'round';
    for (const x of [-6, 6]) { ctx.beginPath(); ctx.moveTo(x, -16); ctx.lineTo(x - 1, -1); ctx.lineWidth = 4.2; ctx.strokeStyle = '#d99a1e'; ctx.stroke(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#f5c23e'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 1, -1); ctx.lineTo(x + 7, 0); ctx.moveTo(x - 1, -1); ctx.lineTo(x + 3, 1.5); ctx.moveTo(x - 1, -1); ctx.lineTo(x - 6, 0); ctx.lineWidth = 2.2; ctx.strokeStyle = '#d99a1e'; ctx.stroke(); }
    // body: plump, lit from the upper left
    ctx.beginPath(); ctx.moveTo(-20, -36); ctx.bezierCurveTo(-26, -20, -12, -12, 2, -13); ctx.bezierCurveTo(18, -14, 24, -26, 21, -40); ctx.bezierCurveTo(17, -50, 6, -46, 0, -44); ctx.bezierCurveTo(-8, -46, -16, -44, -20, -36); ctx.closePath();
    ctx.fillStyle = rg(-2, -32, 28, '#ffffff', '#c3c6d3'); ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OL; ctx.stroke();
    // wing: three layers of feathers
    for (const [dy, l, c] of [[0, 1, '#e4e6ee'], [3, 0.82, '#f2f3f8'], [6, 0.62, '#ffffff']]) { ctx.beginPath(); ctx.moveTo(-12, -34 + dy * 0.5); ctx.quadraticCurveTo(0, -38 + dy, 12 * l + 2, -31 + dy); ctx.quadraticCurveTo(2, -20 + dy * 0.4, -14 * l, -24 + dy * 0.3); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(120,118,135,.7)'; ctx.stroke(); }
    // neck hackles + head
    ctx.beginPath(); ctx.moveTo(6, -42); ctx.bezierCurveTo(8, -54, 12, -62, 20, -64); ctx.bezierCurveTo(27, -62, 28, -52, 24, -42); ctx.bezierCurveTo(20, -36, 10, -36, 6, -42); ctx.fillStyle = rg(14, -56, 16, '#ffffff', '#d2d4df'); ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = OL; ctx.stroke();
    circ(ctx, 20, -60, 8.5); ctx.fillStyle = rg(20, -60, 9, '#ffffff', '#d8dae4'); ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = OL; ctx.stroke();
    // comb: serrated red crest with a glossy highlight
    ctx.beginPath(); ctx.moveTo(12, -64); ctx.quadraticCurveTo(11, -73, 15, -72); ctx.quadraticCurveTo(16, -79, 20, -75); ctx.quadraticCurveTo(23, -81, 25, -74); ctx.quadraticCurveTo(30, -76, 28, -68); ctx.quadraticCurveTo(30, -64, 26, -64); ctx.closePath();
    { const g = ctx.createLinearGradient(14, -80, 26, -63); g.addColorStop(0, '#ff5a5a'); g.addColorStop(1, '#b3121c'); ctx.fillStyle = g; } ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#6e0a10'; ctx.stroke();
    ctx.save(); ctx.globalAlpha *= 0.5; ell(ctx, 18, -73, 2.5, 1.4, -0.5); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
    // beak
    poly(ctx, [[27, -62], [35, -58.5], [27, -56]]); { const g = ctx.createLinearGradient(27, -62, 27, -56); g.addColorStop(0, '#ffcf4a'); g.addColorStop(1, '#d88d10'); ctx.fillStyle = g; } ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#7a4a08'; ctx.stroke();
    // wattles + red ear lobe
    ctx.beginPath(); ctx.moveTo(25, -56); ctx.quadraticCurveTo(29, -46, 24, -47); ctx.quadraticCurveTo(21, -50, 25, -56); { const g = ctx.createLinearGradient(25, -56, 25, -46); g.addColorStop(0, '#f2343c'); g.addColorStop(1, '#a10e18'); ctx.fillStyle = g; } ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = '#6e0a10'; ctx.stroke();
    ell(ctx, 16, -57, 2.2, 2.8); ctx.fillStyle = '#e0303a'; ctx.fill();
    // eye: orange iris, pupil, highlight (or a wink)
    if (o.wink) { ctx.beginPath(); ctx.moveTo(19, -62); ctx.quadraticCurveTo(22, -60, 25, -62); ctx.lineWidth = 1.8; ctx.strokeStyle = '#2a2230'; ctx.stroke(); }
    else { circ(ctx, 22, -62, 2.6); ctx.fillStyle = '#f08a1a'; ctx.fill(); circ(ctx, 22.4, -62, 1.4); ctx.fillStyle = '#1a1420'; ctx.fill(); circ(ctx, 21.6, -62.8, 0.6); ctx.fillStyle = '#ffffff'; ctx.fill(); }
    ctx.restore();
  }
  /** peeks out from behind something: rises at `at`, looks around, hides at `until` (a tiny pop sound only) */
  function Gallito(o = {}) {
    return E({ h: 80, in: 'none', sfx: { in: false }, z: o.z ?? 6, qa: false, ...o, onBake: (me, S, T) => { me._t0 = T(o.at ?? 0); me._t1 = T(o.until ?? 'end'); } }, (ctx, t, me) => {
      const u0 = (t - me._t0) / 0.35, u1 = (me._t1 - t) / 0.3; const k = clamp(Math.min(u0, u1)); if (k <= 0) return;
      const s = o.size ?? 0.8; ctx.save(); ctx.beginPath(); ctx.rect(-80, -200, 160, 200 + (o.clipY ?? 0)); if (o.clip !== false) ctx.clip();
      ctx.translate(0, (1 - ease.out(k)) * 70 * s); ctx.scale(s, s); ctx.rotate(Math.sin(t * 5) * 0.08);
      rooster(ctx, t, { flip: o.flip ?? Math.sin(t * 0.9) > 0.6, wink: o.wink && (t % 2) < 0.25 }); ctx.restore(); });
  }

  // ======================================================================= EVIDENCE
  function note(ctx, t, o = {}) {
    const w = o.w ?? 460, h = o.h ?? 220; ctx.save(); ctx.rotate(o.rot ?? -0.04);
    slab(ctx, () => rr(ctx, -w / 2, -h / 2, w, h, 6), '#fff8ea', { depth: 5, side: '#cbb48a', box: [-w / 2, -h / 2, w, h] });
    ctx.strokeStyle = 'rgba(160,130,90,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w / 2 + 10, 0); ctx.lineTo(w / 2 - 10, 0); ctx.stroke();   // fold
    ctx.save(); ctx.font = `italic ${o.size ?? 44}px Georgia`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#23306a';
    const L = o.lines ?? ['Algún día', 'lo terminaré.']; const rev = o.reveal ?? 1; L.forEach((l, i) => { const n = Math.floor(l.length * clamp(rev * L.length - i)); ctx.fillText(l.slice(0, n), 0, (i - (L.length - 1) / 2) * 62); });
    ctx.restore(); ctx.restore();
  }
  function crumbs(ctx, t, o = {}) { const r = rng(o.seed ?? 5); const n = o.n ?? 26, R = o.r ?? 90;
    for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.55, s = 6 + r() * 14;
      ctx.save(); ctx.translate(x, y); ctx.rotate(r() * TAU); poly(ctx, [[-s, -s * 0.4], [-s * 0.2, -s * 0.7], [s, -s * 0.3], [s * 0.6, s * 0.5], [-s * 0.5, s * 0.6]]);
      const g = ctx.createLinearGradient(-s, -s, s, s); g.addColorStop(0, '#ffe39a'); g.addColorStop(1, '#d08a2e'); ctx.fillStyle = g; ctx.fill(); stroke(ctx, rgba('#6a3a10', 0.6), 1.5);
      if (r() < 0.3) { ell(ctx, 0, 0, s * 0.4, s * 0.25); ctx.fillStyle = '#fff6dc'; ctx.fill(); } ctx.restore(); } }
  /** golden button, o.clean 0..1 reveals the engraved rooster; o.thread draws a blue thread */
  function button(ctx, t, o = {}) {
    const R = o.r ?? 70, cl = clamp(o.clean ?? 0);
    soft(ctx, () => { circ(ctx, 0, 0, R); ctx.fillStyle = C.gold; ctx.fill(); }, 20, 10, 0.4);
    const g = ctx.createLinearGradient(-R, -R, R, R); g.addColorStop(0, '#fff0a8'); g.addColorStop(0.45, '#e8b84a'); g.addColorStop(1, '#9a6a1a'); circ(ctx, 0, 0, R); ctx.fillStyle = g; ctx.fill(); stroke(ctx, C.ink, R * 0.05);
    circ(ctx, 0, 0, R * 0.82); stroke(ctx, rgba('#7a5010', 0.6), R * 0.04);
    ctx.save(); ctx.scale(R / 64, R / 64); ctx.translate(-4, 30); ctx.globalAlpha *= 0.25 + 0.75 * cl; ctx.filter = cl < 1 ? `blur(${(1 - cl) * 2.5}px)` : 'none';
    ctx.strokeStyle = '#7a5010'; ctx.lineWidth = 3.2; ctx.lineJoin = 'round';   // engraved rooster (outline only)
    ctx.beginPath(); ctx.ellipse(0, -30, 22, 17, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(17, -52, 10, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -61); ctx.quadraticCurveTo(13, -72, 17, -63); ctx.quadraticCurveTo(21, -74, 25, -62); ctx.stroke(); ctx.beginPath(); ctx.moveTo(27, -53); ctx.lineTo(36, -50); ctx.lineTo(27, -47); ctx.stroke();
    for (const a of [-0.9, -0.55, -0.2]) { ctx.beginPath(); ctx.ellipse(-24, -40, 6, 20, a, 0, TAU); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-5, -14); ctx.lineTo(-7, 0); ctx.moveTo(6, -14); ctx.lineTo(8, 0); ctx.stroke(); ctx.restore();
    if (cl < 1) { ctx.save(); circ(ctx, 0, 0, R * 0.9); ctx.clip(); const r = rng(9); ctx.globalAlpha *= (1 - cl) * 0.8; for (let i = 0; i < 40; i++) { circ(ctx, (r() - 0.5) * R * 1.8, (r() - 0.5) * R * 1.8, 3 + r() * 9); ctx.fillStyle = r() < 0.5 ? '#6a5a40' : '#4a3a28'; ctx.fill(); } ctx.restore(); }
    for (const [x, y] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) { circ(ctx, x * R / 64, y * R / 64, R * 0.06); ctx.fillStyle = rgba('#5a3a08', 0.7); ctx.fill(); }
    if (o.thread) { ctx.beginPath(); ctx.moveTo(R * 0.15, R * 0.1); ctx.bezierCurveTo(R * 0.8, R * 0.6, R * 0.4, R * 1.2, R * 1.1, R * 1.4); stroke(ctx, '#2f55c9', 4); }
    const sw = ((t * 0.5) % 1); if (cl > 0.5) { ctx.save(); circ(ctx, 0, 0, R); ctx.clip(); const x = -R * 1.5 + sw * R * 3; const sg = ctx.createLinearGradient(x - 30, -R, x + 30, R); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(-R, -R, 2 * R, 2 * R); ctx.restore(); }
  }
  /** clear evidence bag with a label letter */
  function bag(ctx, t, o = {}) { const w = o.w ?? 260, h = o.h ?? 300;
    if (o.content) { ctx.save(); ctx.translate(0, 20); o.content(ctx, t); ctx.restore(); }
    rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fillStyle = 'rgba(220,240,255,.22)'; ctx.fill(); stroke(ctx, 'rgba(255,255,255,.85)', 4);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-w / 2 + 14, -h / 2 + 14, 16, h - 28); rr(ctx, -w / 2, -h / 2, w, 30, 10); ctx.fillStyle = 'rgba(232,50,60,.85)'; ctx.fill();
    slab(ctx, () => rr(ctx, -46, h / 2 - 70, 92, 60, 10), '#ffffff', { depth: 4, box: [-46, h / 2 - 70, 92, 60] }); text(ctx, o.label ?? 'A', 0, h / 2 - 40, { size: 40, color: C.red, ow: 0, shadow: 0 }); }

  // ======================================================================= PARADE COUNTDOWN (HUD, top-right)
  /** o.vals: [{ t, v }] hours left; turns red and pulses ≤ 6 */
  function Countdown(o = {}) {
    return E({ hud: true, z: 89, x: o.x ?? 1680, y: o.y ?? 128, h: 150, in: o.in ?? 'none', sfx: { in: false }, keepOut: true, qa: o.qa, ...o, onBake: (me, S, T) => { me._v = (o.vals || []).map(a => ({ ...a, t: T(a.t) })); } }, (ctx, t, me) => {
      let v = o.v ?? 48, tc = -9; for (const a of me._v || []) if (t >= a.t) { v = a.v; tc = a.t; }
      const urgent = v <= 6, pulse = urgent ? 1 + 0.04 * Math.sin(t * 8) : 1; const w = 340, h = 132; const fl = clamp((t - tc) / 0.35);
      ctx.save(); ctx.scale(pulse, pulse);
      slab(ctx, () => rr(ctx, -w / 2, -h / 2, w, h, 22), urgent ? '#fff1f1' : '#ffffff', { depth: 8, side: urgent ? '#b81d2a' : '#2647a8', box: [-w / 2, -h / 2, w, h] });
      rr(ctx, -w / 2, -h / 2, w, 44, 22); ctx.save(); ctx.clip(); ctx.fillStyle = urgent ? C.red : '#2647c8'; ctx.fillRect(-w / 2, -h / 2, w, 44); ctx.restore();
      text(ctx, o.head ?? 'FESTEJO · SÁBADO', 18, -h / 2 + 23, { size: 24, color: '#ffffff', ow: 0, shadow: 0 });
      // clock icon
      ctx.save(); ctx.translate(-w / 2 + 34, -h / 2 + 22); circ(ctx, 0, 0, 15); ctx.fillStyle = '#ffd23f'; ctx.fill(); stroke(ctx, C.ink, 2.5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -9); ctx.moveTo(0, 0); ctx.lineTo(7 * Math.cos(t * 2), 7 * Math.sin(t * 2)); stroke(ctx, C.ink, 2.5); ctx.restore();
      let lab_ = null; for (const a of me._v || []) if (t >= a.t) lab_ = a.label ?? null; const label = lab_ ?? (v <= 0 ? '00:00 ¡YA!' : `FALTAN ${v} H`); ctx.save(); ctx.translate(0, 24); ctx.scale(1, fl < 1 ? Math.abs(Math.cos(fl * Math.PI)) : 1);
      K.fitText(ctx, label, 0, 0, w - 40, { size: 56, color: urgent ? C.red : C.navy, ow: 0, shadow: 0 }); ctx.restore();
      ctx.restore(); });
  }

  // ======================================================================= ANTIQUE PHONE (hops when ringing)
  function phone(ctx, t, o = {}) { const ring = o.ring ? Math.abs(Math.sin(t * 28)) * 10 : 0; ctx.save(); ctx.translate(0, -ring); ctx.rotate(o.ring ? Math.sin(t * 40) * 0.05 : 0);
    soft(ctx, () => { rr(ctx, -120, -70, 240, 120, 30); ctx.fillStyle = '#222'; ctx.fill(); }, 20, 10);
    const g = ctx.createLinearGradient(0, -80, 0, 60); g.addColorStop(0, '#2c2f3e'); g.addColorStop(1, '#0f111a'); ctx.beginPath(); ctx.moveTo(-120, 50); ctx.lineTo(-90, -60); ctx.quadraticCurveTo(0, -84, 90, -60); ctx.lineTo(120, 50); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); stroke(ctx, C.ink, 4);
    circ(ctx, 0, -6, 46); ctx.fillStyle = '#e9e2d0'; ctx.fill(); stroke(ctx, C.ink, 3); for (let i = 0; i < 10; i++) { const a = -Math.PI * 0.2 + i / 10 * Math.PI * 1.6; circ(ctx, Math.cos(a) * 31, -6 + Math.sin(a) * 31, 7); ctx.fillStyle = '#2c2f3e'; ctx.fill(); }
    if (!o.off) { ctx.save(); ctx.translate(0, -78 - (o.lift ?? 0)); ctx.rotate(o.liftRot ?? 0); rr(ctx, -110, -22, 220, 30, 14); ctx.fillStyle = '#1b1d28'; ctx.fill(); stroke(ctx, C.ink, 3); for (const x of [-100, 100]) { ell(ctx, x, -4, 30, 24); ctx.fillStyle = '#1b1d28'; ctx.fill(); stroke(ctx, C.ink, 3); } ctx.restore(); }
    if (o.ring) for (let k = 0; k < 3; k++) { const u = (t * 1.6 + k / 3) % 1; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(0, -40, 140 + u * 90, sx > 0 ? -0.5 : Math.PI - 0.5 + 1, sx > 0 ? 0.5 : Math.PI + 0.5); stroke(ctx, rgba('#ffd23f', 1 - u), 6); } }
    ctx.restore(); }

  // ======================================================================= WALL CLOCK showing a time (o.h, o.m), pendulum
  function wallClock(ctx, t, o = {}) { const R = o.r ?? 110;
    rr(ctx, -R * 0.55, R * 0.7, R * 1.1, R * 1.9, 18); const bg = ctx.createLinearGradient(-R, 0, R, 0); bg.addColorStop(0, '#6a3e20'); bg.addColorStop(1, '#3a200e'); ctx.fillStyle = bg; ctx.fill(); stroke(ctx, C.ink, 4);
    rr(ctx, -R * 0.4, R * 0.85, R * 0.8, R * 1.6, 12); ctx.fillStyle = 'rgba(255,230,180,.15)'; ctx.fill();
    const sw = Math.sin(t * Math.PI) * 0.28; ctx.save(); ctx.translate(0, R * 0.8); ctx.rotate(sw); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, R * 1.2); stroke(ctx, '#d9a84a', 5); circ(ctx, 0, R * 1.3, R * 0.17); ctx.fillStyle = '#e8b84a'; ctx.fill(); stroke(ctx, C.ink, 3);
    if (o.rooster) { ctx.translate(0, R * 1.45); ctx.scale(0.6, 0.6); ctx.translate(0, 70); rooster(ctx, t, { wink: (t % 2.2) < 0.2 }); } ctx.restore();
    soft(ctx, () => { circ(ctx, 0, 0, R); ctx.fillStyle = '#6a3e20'; ctx.fill(); }, 20, 10);
    circ(ctx, 0, 0, R); ctx.fillStyle = '#5a3418'; ctx.fill(); stroke(ctx, C.ink, 4); circ(ctx, 0, 0, R * 0.86); ctx.fillStyle = '#fbf4e2'; ctx.fill(); stroke(ctx, C.ink, 3);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72); ctx.lineTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8); stroke(ctx, C.ink, i % 3 ? 3 : 6); }
    const hh = (o.h ?? 3) + (o.m ?? 0) / 60, ah = hh / 12 * TAU - Math.PI / 2, am = (o.m ?? 0) / 60 * TAU - Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ah) * R * 0.45, Math.sin(ah) * R * 0.45); stroke(ctx, C.ink, 9); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(am) * R * 0.66, Math.sin(am) * R * 0.66); stroke(ctx, C.ink, 6);
    circ(ctx, 0, 0, 8); ctx.fillStyle = C.red; ctx.fill(); }

  // ======================================================================= SHIP (dark cargo ship, no name), origin = waterline
  function ship(ctx, t, o = {}) { const dark = o.dark !== false; const bob = Math.sin(t * 1.4) * 3; ctx.save(); ctx.translate(0, bob);
    const hull = dark ? '#151a2a' : '#c23b3b';
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7 - r; i++) { rr(ctx, -250 + i * 62 + r * 31, -92 - r * 40, 58, 40, 4); ctx.fillStyle = dark ? ['#2a3350', '#3a2a40', '#243a40'][(i + r) % 3] : ['#e8a23a', '#2f7bd6', '#14a85a'][(i + r) % 3]; ctx.fill(); }
    if (o.cargo) { ctx.save(); ctx.translate(-40, -90); ctx.scale(0.28, 0.28); o.cargo(ctx, t); ctx.restore(); }
    rr(ctx, 200, -190, 90, 140, 8); ctx.fillStyle = dark ? '#1f263a' : '#f2f2f2'; ctx.fill(); for (const x of [214, 248]) { rr(ctx, x, -170, 22, 16, 3); ctx.fillStyle = o.lights ? '#ffd98a' : '#0c101c'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-320, -52); ctx.lineTo(330, -52); ctx.lineTo(296, 34); ctx.lineTo(-286, 34); ctx.closePath(); ctx.fillStyle = hull; ctx.fill(); stroke(ctx, rgba('#000', 0.6), 3);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(-300, -48, 620, 8);
    if (o.flag) { ctx.beginPath(); ctx.moveTo(290, -190); ctx.lineTo(290, -250); stroke(ctx, '#222', 4); rr(ctx, 292, -250, 46, 30, 2); ctx.fillStyle = '#555'; ctx.fill(); }
    ctx.restore(); }

  // ======================================================================= RECEIPT
  function receipt(ctx, t, o = {}) { const w = 300, h = 440; ctx.save(); ctx.rotate(o.rot ?? 0.05);
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); for (let x = -w / 2; x <= w / 2; x += 20) ctx.lineTo(x + 10, -h / 2 + (((x / 20) | 0) % 2 ? 8 : 0)); ctx.lineTo(w / 2, h / 2); for (let x = w / 2; x >= -w / 2; x -= 20) ctx.lineTo(x - 10, h / 2 - (((x / 20) | 0) % 2 ? 8 : 0)); ctx.closePath();
    soft(ctx, () => { ctx.fillStyle = '#fbfaf4'; ctx.fill(); }, 20, 10); ctx.fillStyle = '#fbfaf4'; ctx.fill(); stroke(ctx, rgba(C.ink, 0.5), 2.5);
    text(ctx, 'COMBUSTIBLE MARINO', 0, -h / 2 + 40, { size: 22, color: '#333', ow: 0, shadow: 0 }); for (let i = 0; i < 6; i++) { rr(ctx, -w / 2 + 30, -h / 2 + 80 + i * 34, (i % 2 ? 140 : 200), 10, 4); ctx.fillStyle = 'rgba(60,60,70,.35)'; ctx.fill(); rr(ctx, w / 2 - 80, -h / 2 + 80 + i * 34, 50, 10, 4); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-w / 2 + 24, h / 2 - 140); ctx.lineTo(w / 2 - 24, h / 2 - 140); stroke(ctx, rgba('#333', 0.6), 2, [8, 6]);
    text(ctx, 'TOTAL', -60, h / 2 - 100, { size: 34, color: '#333', ow: 0, shadow: 0 }); const rev = clamp(o.reveal ?? 1);
    ctx.save(); ctx.globalAlpha *= rev; ctx.translate(70, h / 2 - 100); ctx.scale(0.6 + 0.4 * ease.back(rev), 0.6 + 0.4 * ease.back(rev)); text(ctx, '8.450 €', 0, 0, { size: 46, color: '#1d3a8a', ow: 0, shadow: 0 }); ctx.restore();
    if (o.rooster) { ctx.save(); ctx.translate(w / 2 - 50, h / 2 - 34); ctx.scale(0.42, 0.42); ctx.globalAlpha *= 0.85; rooster(ctx, t, {}); ctx.restore(); }
    ctx.restore(); }

  // ======================================================================= FLAG THREAD (3 vertical stripes, faded)
  function fabric(ctx, t, o = {}) { const w = 320, h = 220, wave = (x) => Math.sin(x * 0.03 + t * 2) * 8;
    ctx.save(); ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + wave(0)); for (let x = -w / 2; x <= w / 2; x += 10) ctx.lineTo(x, -h / 2 + wave(x)); ctx.lineTo(w / 2 - 30, h / 2 + wave(w)); for (let x = w / 2 - 30; x >= -w / 2; x -= 18) ctx.lineTo(x, h / 2 + wave(x) + ((x / 18 | 0) % 2 ? 10 : -6)); ctx.closePath();
    soft(ctx, () => { ctx.fillStyle = '#ddd'; ctx.fill(); }, 18, 8); ctx.save(); ctx.clip(); const cols = o.cols ?? ['#a9b4d0', '#f1efe8', '#d8a9a9'];
    cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-w / 2 + i * w / 3, -h, w / 3 + 1, h * 2); }); const sh = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); for (let k = 0; k <= 6; k++) sh.addColorStop(k / 6, k % 2 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.12)'); ctx.fillStyle = sh; ctx.fillRect(-w, -h, w * 2, h * 2);
    const r = rng(4); ctx.globalAlpha *= 0.25; for (let i = 0; i < 60; i++) { ctx.fillStyle = r() < 0.5 ? '#8a6a3a' : '#ffffff'; ctx.fillRect((r() - 0.5) * w, (r() - 0.5) * h, 2 + r() * 8, 1 + r() * 3); } ctx.restore(); stroke(ctx, rgba(C.ink, 0.6), 3); ctx.restore(); }

  // ======================================================================= BLUEPRINT with signature
  function blueprint(ctx, t, o = {}) { const w = 860, h = 520, un = clamp(o.unroll ?? 1);
    ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w * un, h); ctx.clip();
    soft(ctx, () => { rr(ctx, -w / 2, -h / 2, w, h, 6); ctx.fillStyle = '#e9dcb8'; ctx.fill(); }, 26, 12);
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#f1e6c6'); g.addColorStop(1, '#dccb9c'); rr(ctx, -w / 2, -h / 2, w, h, 6); ctx.fillStyle = g; ctx.fill(); stroke(ctx, rgba('#6b4e2e', 0.6), 3);
    ctx.strokeStyle = 'rgba(40,60,120,.75)'; ctx.lineWidth = 3;
    // palace elevation: long wings + central dome
    ctx.strokeRect(-360, 40, 720, 120); for (let i = 0; i < 18; i++) ctx.strokeRect(-344 + i * 38, 64, 20, 50); ctx.strokeRect(-130, -20, 260, 60);
    ctx.beginPath(); ctx.ellipse(0, -20, 110, 150, 0, Math.PI, 0); ctx.stroke(); for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(0, -20, Math.abs(i) * 26 + 2, 150, 0, Math.PI, 0); ctx.lineWidth = 1.6; ctx.stroke(); } ctx.lineWidth = 3;
    ctx.strokeRect(-16, -200, 32, 34); ctx.beginPath(); ctx.moveTo(-400, 160); ctx.lineTo(400, 160); ctx.stroke();
    ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(-380, 200); ctx.lineTo(380, 200); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '24px Georgia'; ctx.fillStyle = 'rgba(40,60,120,.85)'; ctx.textAlign = 'left'; ctx.fillText('PALACIO LEGISLATIVO FEDERAL · MÉXICO', -400, -220);
    // signature
    const sg = clamp(o.sign ?? 1); ctx.save(); ctx.beginPath(); ctx.rect(150, 190, 260 * sg, 70); ctx.clip(); ctx.font = 'italic 46px Georgia'; ctx.fillStyle = '#23306a'; ctx.fillText('É. Bénard', 170, 240); ctx.restore();
    ctx.restore();
    if (un < 1) { const x = -w / 2 + w * un; ctx.save(); rr(ctx, x - 22, -h / 2 - 10, 44, h + 20, 22); const rg = ctx.createLinearGradient(x - 22, 0, x + 22, 0); rg.addColorStop(0, '#c8b78a'); rg.addColorStop(0.5, '#f4ead0'); rg.addColorStop(1, '#a8966a'); ctx.fillStyle = rg; ctx.fill(); stroke(ctx, rgba('#6b4e2e', 0.7), 3); ctx.restore(); } }

  // ======================================================================= OLD PHOTO / ENGRAVING (sepia insert)
  // o.kind: 'cornerstone' 'pasteleria' 'barcos' 'benard' 'legislativo' 'obreros' 'bellas' 'skeleton' 'carlota' ; o.cap = caption under the photo
  function oldPhoto(ctx, t, o = {}) {
    const w = o.w ?? 760, h = o.h ?? 520; ctx.save(); ctx.rotate(o.rot ?? -0.025);
    soft(ctx, () => { rr(ctx, -w / 2 - 22, -h / 2 - 22, w + 44, h + 92, 6); ctx.fillStyle = '#f4ecd8'; ctx.fill(); }, 30, 14, 0.45);
    rr(ctx, -w / 2 - 22, -h / 2 - 22, w + 44, h + 92, 6); ctx.fillStyle = '#f4ecd8'; ctx.fill();
    ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 3); ctx.clip();
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#e6d2a8'); g.addColorStop(1, '#b8996a'); ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
    const S = '#5a3e22', SL = '#8a6a44', SD = '#3a2612'; ctx.fillStyle = S; ctx.strokeStyle = S; ctx.lineWidth = 3;
    const k = o.kind; const r = rng(k.length * 7);
    const person = (x, y, s, hat = 'top', fill = SD) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-18, -70); ctx.quadraticCurveTo(0, -84, 18, -70); ctx.lineTo(22, 0); ctx.closePath(); ctx.fill(); circ(ctx, 0, -92, 15); ctx.fill();
      if (hat === 'top') { ctx.fillRect(-13, -132, 26, 30); ctx.fillRect(-20, -104, 40, 5); } else if (hat === 'chef') { ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.ellipse(0, -118, 18, 16, 0, 0, TAU); ctx.fill(); ctx.fillRect(-13, -112, 26, 12); } else if (hat === 'som') { ctx.beginPath(); ctx.ellipse(0, -104, 30, 6, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -108, 13, 13, 0, Math.PI, 0); ctx.fill(); } else if (hat === 'helmet') { ctx.beginPath(); ctx.ellipse(0, -104, 17, 12, 0, Math.PI, 0); ctx.fill(); } ctx.restore(); };
    if (k === 'cornerstone') { ctx.fillStyle = SL; ctx.fillRect(-w / 2, 120, w, h); for (let i = 0; i < 11; i++) person(-330 + i * 66 + (r() - 0.5) * 20, 150 + (i % 2) * 14, 1.05 + r() * 0.2, 'top');
      ctx.fillStyle = '#9a8060'; ctx.fillRect(-90, 60, 180, 70); ctx.strokeStyle = SD; ctx.strokeRect(-90, 60, 180, 70); const bx = Math.sin(t * 1.2) * 4; ctx.fillStyle = '#6a5030'; ctx.fillRect(-40 + bx, -40 + ((t * 18) % 60), 80, 50); ctx.beginPath(); ctx.moveTo(bx, -40 + ((t * 18) % 60)); ctx.lineTo(bx, -h / 2); ctx.stroke();
      ctx.font = '30px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = SD; ctx.fillText('1910', 0, 110); }
    if (k === 'pasteleria') { ctx.fillStyle = '#c8ad80'; ctx.fillRect(-300, -200, 600, 400); ctx.fillStyle = SD; ctx.fillRect(-300, -200, 600, 60); ctx.font = 'bold 38px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#efe2c4'; ctx.fillText('PASTELERÍA', 0, -158);
      ctx.fillStyle = '#e8d8b4'; ctx.fillRect(-250, -110, 220, 170); ctx.fillRect(40, -110, 210, 260); ctx.strokeStyle = SD; ctx.strokeRect(-250, -110, 220, 170); ctx.strokeRect(40, -110, 210, 260);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = SL; ctx.beginPath(); ctx.ellipse(-200 + i * 50, 30, 20, 12, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(-200 + i * 50, -30, 18, 10, 0, 0, TAU); ctx.fill(); }
      person(150, 150, 1.5, 'chef'); ctx.font = '26px Georgia'; ctx.fillStyle = SD; ctx.fillText('TACUBAYA · 1832', 0, 230); }
    if (k === 'barcos') { ctx.fillStyle = '#c9b48c'; ctx.fillRect(-w / 2, 60, w, h); for (let i = 0; i < 4; i++) { const x = -280 + i * 170, y = 60 - (i % 2) * 20; ctx.fillStyle = SD; ctx.beginPath(); ctx.moveTo(x - 70, y); ctx.lineTo(x + 70, y); ctx.lineTo(x + 50, y + 26); ctx.lineTo(x - 50, y + 26); ctx.closePath(); ctx.fill();
        for (const mx of [-30, 10, 40]) { ctx.fillRect(x + mx, y - 130, 4, 130); for (let s = 0; s < 3; s++) { ctx.fillStyle = '#efe2c4'; ctx.fillRect(x + mx - 22 + s * 2, y - 120 + s * 38, 44 - s * 4, 28); ctx.fillStyle = SD; } }
        const pf = (t * 0.6 + i * 0.3) % 1; ctx.fillStyle = `rgba(240,230,210,${0.8 - pf * 0.7})`; circ(ctx, x + 80 + pf * 60, y - 10 - pf * 40, 20 + pf * 40); ctx.fill(); }
      ctx.fillStyle = SL; ctx.fillRect(-w / 2, 150, w, 120); ctx.fillStyle = SD; for (let i = 0; i < 8; i++) ctx.fillRect(-360 + i * 100, 130 - (i % 3) * 18, 60, 30 + (i % 3) * 18); ctx.font = '26px Georgia'; ctx.textAlign = 'center'; ctx.fillText('VERACRUZ · 1838', 0, 230); }
    if (k === 'benard') { ctx.fillStyle = '#cdb68a'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.save(); ctx.translate(-60, 40); ctx.fillStyle = SD; ctx.beginPath(); ctx.moveTo(-170, 230); ctx.quadraticCurveTo(-160, 40, 0, 20); ctx.quadraticCurveTo(160, 40, 170, 230); ctx.fill();
        ctx.fillStyle = '#d9c39a'; ell(ctx, 0, -90, 78, 98); ctx.fill(); ctx.fillStyle = SD; ctx.beginPath(); ctx.ellipse(0, -10, 70, 70, 0, 0, Math.PI); ctx.fill(); ctx.beginPath(); ctx.moveTo(-50, -44); ctx.quadraticCurveTo(0, -20, 50, -44); ctx.quadraticCurveTo(0, -30, -50, -44); ctx.lineWidth = 10; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -170, 70, 30, 0, Math.PI, 0); ctx.fill(); for (const sx of [-1, 1]) { circ(ctx, sx * 28, -96, 7); ctx.fill(); } ctx.restore();
      ctx.save(); ctx.translate(200, 120); ctx.rotate(-0.5); ctx.fillStyle = '#efe2c4'; ctx.fillRect(-30, -150, 60, 300); ctx.strokeStyle = SD; ctx.strokeRect(-30, -150, 60, 300); ctx.restore(); ctx.font = 'italic 30px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = SD; ctx.fillText('Émile Bénard', 0, 240); }
    if (k === 'legislativo' || k === 'skeleton') { ctx.fillStyle = SL; ctx.fillRect(-w / 2, 160, w, 200); ctx.strokeStyle = SD; ctx.lineWidth = 3;
      if (k === 'legislativo') { ctx.fillStyle = '#d8c39a'; ctx.fillRect(-340, 30, 680, 130); ctx.strokeRect(-340, 30, 680, 130); for (let i = 0; i < 16; i++) { ctx.strokeRect(-320 + i * 41, 60, 18, 60); } ctx.fillRect(-120, -30, 240, 60); ctx.strokeRect(-120, -30, 240, 60);
        ctx.beginPath(); ctx.ellipse(0, -30, 100, 140, 0, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.strokeRect(-14, -200, 28, 30); ctx.font = '26px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = SD; ctx.fillText('PROYECTO · 1897', 0, 230); }
      else { ctx.save(); ctx.translate(0, 160); ctx.scale(0.62, 0.62); monument(ctx, t, { mode: 'skeleton', steel: SD, lw: 3 }); ctx.restore(); ctx.font = '26px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = SD; ctx.fillText('CIUDAD DE MÉXICO · 1920', 0, 230); } }
    if (k === 'obreros') { ctx.save(); ctx.translate(0, 190); ctx.scale(0.64, 0.64); monument(ctx, t, { mode: 'sepia', lanternOff: false }); ctx.restore();
      ctx.strokeStyle = SD; ctx.lineWidth = 2.5; for (let x = -200; x <= 200; x += 40) { ctx.beginPath(); ctx.moveTo(x, 190); ctx.lineTo(x, -150); ctx.stroke(); } for (let y = 150; y > -150; y -= 50) { ctx.beginPath(); ctx.moveTo(-200, y); ctx.lineTo(200, y); ctx.stroke(); }
      for (let i = 0; i < 6; i++) person(-170 + i * 68, 150 - (i % 3) * 100, 0.55, 'helmet'); ctx.font = '26px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = SD; ctx.fillText('OBRAS · 1933-1938', 0, 230); }
    if (k === 'bellas') { ctx.fillStyle = SL; ctx.fillRect(-w / 2, 150, w, 200); ctx.fillStyle = '#f2e6c8'; ctx.fillRect(-300, 0, 600, 150); ctx.strokeStyle = SD; ctx.strokeRect(-300, 0, 600, 150); for (let i = 0; i < 10; i++) { ctx.fillStyle = '#d8c8a2'; ctx.fillRect(-280 + i * 58, 20, 24, 110); }
      ctx.fillStyle = '#e8b84a'; ctx.beginPath(); ctx.ellipse(0, 0, 110, 120, 0, Math.PI, 0); ctx.fill(); ctx.stroke(); for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 200, 0, 50, 60, 0, Math.PI, 0); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#c99a40'; ctx.fillRect(-16, -150, 32, 30); ctx.font = '26px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = SD; ctx.fillText('BELLAS ARTES · ADAMO BOARI', 0, 230); }
    if (k === 'carlota') { ctx.fillStyle = '#cdb68a'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.save(); ctx.translate(0, 60); ctx.fillStyle = SD; ctx.beginPath(); ctx.moveTo(-200, 220); ctx.quadraticCurveTo(-150, 40, 0, 30); ctx.quadraticCurveTo(150, 40, 200, 220); ctx.fill(); ctx.fillStyle = '#d9c39a'; ell(ctx, 0, -70, 62, 80); ctx.fill(); ctx.fillStyle = SD; ctx.beginPath(); ctx.ellipse(0, -110, 76, 56, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#e8c86a'; poly(ctx, [[-40, -150], [-30, -190], [-12, -160], [0, -200], [12, -160], [30, -190], [40, -150]]); ctx.fill(); ctx.restore(); ctx.font = 'italic 30px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = SD; ctx.fillText('Carlota de Bélgica', 0, 240); }
    // grain + scratches + vignette
    ctx.globalAlpha = 0.2; for (let i = 0; i < 90; i++) { ctx.fillStyle = r() < 0.5 ? '#2a1a0a' : '#fff6e0'; ctx.fillRect((r() - 0.5) * w, (r() - 0.5) * h, 1 + r() * 2, 1 + r() * 2); }
    ctx.globalAlpha = 0.25; ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 1; const sx_ = ((t * 37) % 1) * w - w / 2; ctx.beginPath(); ctx.moveTo(sx_, -h / 2); ctx.lineTo(sx_ + 10, h / 2); ctx.stroke(); ctx.globalAlpha = 1;
    const vg = ctx.createRadialGradient(0, 0, Math.min(w, h) * 0.3, 0, 0, Math.max(w, h) * 0.7); vg.addColorStop(0, 'rgba(60,35,10,0)'); vg.addColorStop(1, 'rgba(60,35,10,.55)'); ctx.fillStyle = vg; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
    if (o.cap) { ctx.save(); ctx.font = 'italic 30px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#4a3a2a'; ctx.fillText(o.cap, 0, h / 2 + 36); ctx.restore(); }
    ctx.restore(); }

  // ======================================================================= CCTV frame (B/W, timestamp, REC)
  function cctv(ctx, t, o = {}) { const w = 900, h = 520;
    soft(ctx, () => { rr(ctx, -w / 2 - 18, -h / 2 - 18, w + 36, h + 36, 18); ctx.fillStyle = '#1a1c24'; ctx.fill(); }, 30, 14);
    rr(ctx, -w / 2 - 18, -h / 2 - 18, w + 36, h + 36, 18); ctx.fillStyle = '#1a1c24'; ctx.fill();
    ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 8); ctx.clip(); ctx.fillStyle = '#2a2c30'; ctx.fillRect(-w / 2, -h / 2, w, h);
    // plaza in grey: floor + crypt + fence
    ctx.fillStyle = '#4a4c50'; ctx.fillRect(-w / 2, 40, w, h); ctx.strokeStyle = 'rgba(200,200,200,.15)'; for (let x = -w; x < w; x += 80) { ctx.beginPath(); ctx.moveTo(x * 0.6, 40); ctx.lineTo(x * 1.4, h / 2); ctx.stroke(); }
    ctx.save(); ctx.filter = 'grayscale(1)'; ctx.translate(0, 140); ctx.scale(1.4, 1.4); pits(ctx, t, {}); ctx.restore();
    for (let x = -w / 2 + 30; x < w / 2; x += 46) { ctx.fillStyle = '#6a6c70'; ctx.fillRect(x, -30, 6, 80); } ctx.fillRect(-w / 2, -24, w, 6); ctx.fillRect(-w / 2, 10, w, 6);
    // the digging shadow
    if (o.dig !== false) { const d = Math.sin(t * 5); ctx.save(); ctx.translate(o.digX ?? -40, 150); ctx.fillStyle = '#0a0a0c';
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-24, -110); ctx.quadraticCurveTo(0, -130, 24, -110); ctx.lineTo(30, 0); ctx.closePath(); ctx.fill(); circ(ctx, 0, -146, 26); ctx.fill(); ctx.beginPath(); ctx.ellipse(6, -170, 40, 13, -0.2, 0, TAU); ctx.fill();   // beret!
      ctx.save(); ctx.translate(30, -80); ctx.rotate(0.6 + d * 0.35); ctx.fillRect(-4, 0, 8, 120); ctx.beginPath(); ctx.ellipse(0, 130, 22, 30, 0, 0, TAU); ctx.fill(); ctx.restore(); ctx.restore();
      ell(ctx, 60, 190, 80, 18); ctx.fillStyle = '#121214'; ctx.fill(); }
    // noise + scanlines
    const r = rng(Math.floor(t * 12)); ctx.globalAlpha = 0.18; for (let i = 0; i < 260; i++) { ctx.fillStyle = r() < 0.5 ? '#000' : '#fff'; ctx.fillRect((r() - 0.5) * w, (r() - 0.5) * h, 2, 2); } ctx.globalAlpha = 1;
    for (let y = -h / 2; y < h / 2; y += 4) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-w / 2, y, w, 2); }
    ctx.restore();
    if ((t % 1) < 0.6) { circ(ctx, -w / 2 + 40, -h / 2 + 36, 11); ctx.fillStyle = '#ff3030'; ctx.fill(); } text(ctx, 'REC', -w / 2 + 92, -h / 2 + 37, { size: 28, color: '#ffffff', ow: 0, shadow: 0 });
    ctx.save(); ctx.font = '26px Menlo'; ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; const s = Math.floor(t) % 60; ctx.fillText(`CAM 03 · 19-11 · 02:4${Math.floor(t / 10) % 10}:${String(s).padStart(2, '0')}`, w / 2 - 24, -h / 2 + 38); ctx.restore(); }

  // ======================================================================= MICROSCOPE monitor content
  function scope(ctx, t, o = {}) { const R = 230; soft(ctx, () => { circ(ctx, 0, 0, R + 24); ctx.fillStyle = '#2a3040'; ctx.fill(); }, 26, 12);
    circ(ctx, 0, 0, R + 24); ctx.fillStyle = '#2a3040'; ctx.fill(); stroke(ctx, C.ink, 4); circ(ctx, 0, 0, R); const g = ctx.createRadialGradient(0, 0, 10, 0, 0, R); g.addColorStop(0, '#fff8e6'); g.addColorStop(1, '#e8d4a8'); ctx.fillStyle = g; ctx.fill();
    ctx.save(); circ(ctx, 0, 0, R); ctx.clip(); ctx.scale(2.4, 2.4); crumbs(ctx, t, { n: 18, r: 80, seed: 8 }); ctx.restore();
    ctx.save(); circ(ctx, 0, 0, R); ctx.clip(); ctx.strokeStyle = 'rgba(40,60,120,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.moveTo(0, -R); ctx.lineTo(0, R); ctx.stroke(); ctx.restore(); }

  // ======================================================================= DOMES side by side (Brussels vs Mexico)
  function brusselsDome(ctx, t) { // Palais de Justice (Brussels), three-quarter view: huge stone base with colonnades, temple tiers, columned drum, ribbed dome, small crown
    const DXb = 70, DYb = -30, L = '#d9d2c4', M = '#b4ab9a', D = '#8a8170', TOP = '#ece6da';
    const box = (x0, y0, w, h, f = L) => { // front face + right side + top, origin bottom-left of the front face
      ctx.beginPath(); ctx.moveTo(x0 + w, y0); ctx.lineTo(x0 + w + DXb, y0 + DYb); ctx.lineTo(x0 + w + DXb, y0 - h + DYb); ctx.lineTo(x0 + w, y0 - h); ctx.closePath(); ctx.fillStyle = D; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x0, y0 - h); ctx.lineTo(x0 + DXb, y0 - h + DYb); ctx.lineTo(x0 + w + DXb, y0 - h + DYb); ctx.lineTo(x0 + w, y0 - h); ctx.closePath(); ctx.fillStyle = TOP; ctx.fill();
      const g = ctx.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, shade(f, 0.08)); g.addColorStop(1, shade(f, -0.1)); ctx.fillStyle = g; ctx.fillRect(x0, y0 - h, w, h);
      ctx.strokeStyle = 'rgba(40,34,26,.55)'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0 - h, w, h); };
    const cols = (x0, y0, w, h, n, r = 0.32) => { const st = w / n; for (let i = 0; i < n; i++) { const cx = x0 + st * (i + 0.5), cw = st * r; const g = ctx.createLinearGradient(cx - cw, 0, cx + cw, 0); g.addColorStop(0, '#f4efe4'); g.addColorStop(0.6, '#cfc6b4'); g.addColorStop(1, '#9a907e'); ctx.fillStyle = 'rgba(60,50,40,.35)'; ctx.fillRect(cx - cw * 1.6, y0 - h, cw * 3.2, h); ctx.fillStyle = g; ctx.fillRect(cx - cw, y0 - h + 6, cw * 2, h - 12); ctx.fillStyle = TOP; ctx.fillRect(cx - cw * 1.4, y0 - h, cw * 2.8, 7); ctx.fillRect(cx - cw * 1.4, y0 - 7, cw * 2.8, 7); } };
    ctx.save(); ctx.filter = 'blur(10px)'; ell(ctx, 40, 6, 360, 26); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
    box(-300, 0, 600, 150); cols(-290, -14, 580, 112, 16); ctx.fillStyle = 'rgba(40,30,20,.12)'; ctx.fillRect(-300, -150, 600, 14);           // base with colonnade
    box(-110, -150, 220, 150); cols(-104, -160, 208, 120, 6, 0.3);                                                                                 // central portico
    ctx.beginPath(); ctx.moveTo(-122, -300); ctx.lineTo(0, -356); ctx.lineTo(122, -300); ctx.closePath(); ctx.fillStyle = TOP; ctx.fill(); ctx.strokeStyle = 'rgba(40,34,26,.6)'; ctx.stroke();   // pediment
    box(-190, -150, 70, 120, M); box(120, -150, 70, 120, M);                                                                                        // side wings
    box(-150, -300, 300, 60); for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(70,60,48,.35)'; ctx.fillRect(-140 + i * 38, -350, 14, 42); }       // attic tier
    box(-120, -360, 240, 34, M);
    // drum with columns (cylinder)
    const cy0 = -394, R_ = 112, Hd = 92; const dg = ctx.createLinearGradient(-R_, 0, R_, 0); dg.addColorStop(0, '#efe9dc'); dg.addColorStop(0.55, '#c9c0ae'); dg.addColorStop(1, '#857b6a');
    ctx.fillStyle = dg; ctx.fillRect(-R_ + 34, cy0 - Hd, 2 * R_, Hd); ell(ctx, 34, cy0, R_, 18); ctx.fill();
    for (let i = 0; i < 12; i++) { const a = Math.PI * (i + 0.5) / 12, x = 34 - Math.cos(a) * R_ * 0.96, w = 7 * Math.sin(a) + 2; ctx.fillStyle = `rgba(255,252,244,${0.25 + 0.5 * Math.sin(a) * (x < 34 ? 1 : 0.6)})`; ctx.fillRect(x - w / 2, cy0 - Hd + 8, w, Hd - 14); ctx.fillStyle = 'rgba(50,40,30,.3)'; ctx.fillRect(x + w / 2, cy0 - Hd + 8, 3, Hd - 14); }
    ell(ctx, 34, cy0 - Hd, R_ + 8, 16); ctx.fillStyle = TOP; ctx.fill();
    // ribbed dome (bluish-grey metal)
    const top = cy0 - Hd - 150; ctx.beginPath(); ctx.moveTo(34 - R_, cy0 - Hd); ctx.bezierCurveTo(34 - R_, top + 30, 34 - 40, top, 34, top); ctx.bezierCurveTo(34 + 40, top, 34 + R_, top + 30, 34 + R_, cy0 - Hd); ctx.closePath();
    const mg = ctx.createRadialGradient(34 - 50, top + 50, 10, 34, cy0 - Hd - 40, 170); mg.addColorStop(0, '#c8d2dc'); mg.addColorStop(0.5, '#7f8c9a'); mg.addColorStop(1, '#3e4652'); ctx.fillStyle = mg; ctx.fill(); ctx.strokeStyle = 'rgba(20,24,30,.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.clip(); for (let i = 1; i < 10; i++) { const a = Math.PI * i / 10, xr = -Math.cos(a) * R_; ctx.beginPath(); ctx.moveTo(34 + xr, cy0 - Hd); ctx.quadraticCurveTo(34 + xr * 0.7, top + 10, 34, top); ctx.strokeStyle = 'rgba(230,236,244,.35)'; ctx.lineWidth = 2.5; ctx.stroke(); } ctx.restore();
    // small crown (no lantern): gilded ring + spike
    rr(ctx, 34 - 16, top - 22, 32, 24, 4); ctx.fillStyle = '#c9a548'; ctx.fill(); ctx.strokeStyle = '#6a5420'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34 - 10, top - 22); ctx.lineTo(34, top - 56); ctx.lineTo(34 + 10, top - 22); ctx.closePath(); ctx.fillStyle = '#e2c25e'; ctx.fill(); ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const sp = ctx.createRadialGradient(34, top - 40, 0, 34, top - 40, 40); sp.addColorStop(0, `rgba(255,230,150,${0.35 + 0.15 * Math.sin(t * 3)})`); sp.addColorStop(1, 'rgba(255,230,150,0)'); ctx.fillStyle = sp; ctx.fillRect(-6, top - 80, 80, 80); ctx.restore();
  }

  // ======================================================================= big 3-2-1 countdown (screen)
  function Count321(o = {}) { const n = o.n ?? 3, step = o.step ?? 0.9;
    return E({ hud: true, z: 92, x: o.x ?? 960, y: o.y ?? 470, h: 300, in: 'none', sfx: { in: false }, ...o, onBake: (me, S, T, cues) => { me._t0 = T(o.at ?? 0); for (let i = 0; i < n; i++) cues.push({ t: S.start + me._t0 + i * step, kind: 'tick', x: 960, gain: -4 }); cues.push({ t: S.start + me._t0 + n * step, kind: 'ding_ok', x: 960, gain: 0 }); } }, (ctx, t, me) => {
      const u = t - me._t0; if (u < 0 || u > n * step) return; const i = Math.floor(u / step), f = (u % step) / step; const num = n - i;
      const s = f < 0.2 ? 0.5 + 0.7 * ease.back(f / 0.2) : 1.2 - 0.2 * f; ctx.save(); ctx.globalAlpha *= f > 0.8 ? 1 - (f - 0.8) / 0.2 : 1; ctx.scale(s, s);
      soft(ctx, () => { circ(ctx, 0, 0, 150); ctx.fillStyle = '#fff'; ctx.fill(); }, 30, 14); slab(ctx, () => circ(ctx, 0, 0, 150), '#ffffff', { depth: 12, side: '#2647a8', box: [-150, -150, 300, 300] });
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 132, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.closePath(); ctx.fillStyle = rgba('#2f7cf6', 0.18); ctx.fill();
      text(ctx, String(num), 0, 10, { size: 190, color: num === 1 ? C.red : C.navy, ow: 0, shadow: 0 }); ctx.restore(); }); }

  // ======================================================================= TRUE/FALSE board
  function tfBoard(ctx, t, o = {}) { const w = 760, h = 300, ans = o.ans; // ans: 'V' | 'F' | null ; o.n number ; o.lit 0..1
    slab(ctx, () => rr(ctx, -w / 2, -h / 2, w, h, 30), '#ffffff', { depth: 12, side: '#2647a8', box: [-w / 2, -h / 2, w, h] });
    rr(ctx, -w / 2, -h / 2, w, 70, 30); ctx.save(); ctx.clip(); ctx.fillStyle = '#2647c8'; ctx.fillRect(-w / 2, -h / 2, w, 70); ctx.restore(); text(ctx, `¿VERDAD O PELÍCULA? · ${o.n ?? 1}`, 0, -h / 2 + 36, { size: 38, color: '#ffffff', ow: 0, shadow: 0 });
    for (const [x, L, c] of [[-180, 'VERDAD', C.green], [180, 'PELÍCULA', '#7b3fe0']]) { const on = ans && ((L[0] === ans)); const lit = on ? clamp(o.lit ?? 1) : 0; const sc = 1 + 0.06 * lit;
      ctx.save(); ctx.translate(x, 50); ctx.scale(sc, sc); slab(ctx, () => rr(ctx, -150, -60, 300, 120, 26), lit > 0.5 ? c : mix('#eef1f8', c, 0.12), { depth: 8, side: shade(c, -0.35), box: [-150, -60, 300, 120] });
      text(ctx, L, 0, 4, { size: 44, color: lit > 0.5 ? '#ffffff' : shade(c, -0.2), ow: 0, shadow: 0 }); ctx.restore(); } }

  // ======================================================================= STADIUM STAND (for the eliminated) seats
  function standBack(ctx, t, o = {}) {   // static stand rows behind the balls
    const rows = o.rows ?? 3, y0 = o.y0 ?? 520, rh = o.rh ?? 150;
    for (let k = rows - 1; k >= 0; k--) { const y = y0 + k * rh; const g = ctx.createLinearGradient(0, y - 40, 0, y + 30); g.addColorStop(0, '#5a1420'); g.addColorStop(1, '#320a12'); ctx.fillStyle = g; ctx.fillRect(-300, y - 40, 2520, 70); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-300, y - 40, 2520, 5);
      for (let x = -260; x < 2200; x += 92) { rr(ctx, x, y - 70, 74, 44, 10); const sg = ctx.createLinearGradient(0, y - 70, 0, y - 26); sg.addColorStop(0, '#e0343f'); sg.addColorStop(1, '#9a1424'); ctx.fillStyle = sg; ctx.fill(); }
      ctx.fillStyle = 'rgba(0,0,20,.35)'; ctx.fillRect(-300, y + 30, 2520, 14); }
  }

  return { E, soft, monument, monumentTop, pits, crane, ball, Ball, tamalero, Tamalero, rooster, Gallito, note, crumbs, button, bag, Countdown, phone, wallClock, ship, receipt, fabric, blueprint, oldPhoto, cctv, scope, brusselsDome, Count321, tfBoard, standBack,
    Monument: (o = {}) => E({ h: 640, in: 'none', sfx: { in: false }, ...o }, (ctx, t) => monument(ctx, t, { ...o, glow: typeof o.glow === 'function' ? o.glow(t) : o.glow })),
    Pits: (o = {}) => E({ h: 80, in: 'none', sfx: { in: false }, ...o }, (ctx, t) => pits(ctx, t, o)),
    Crane: (o = {}) => E({ h: o.h ?? 900, in: 'none', sfx: { in: false }, qa: false, bleed: true, ...o }, (ctx, t) => crane(ctx, t, { ...o, hookX: typeof o.hookX === 'function' ? o.hookX(t) : o.hookX, hookY: typeof o.hookY === 'function' ? o.hookY(t) : o.hookY })),
    Note: (o = {}) => E({ in: 'popCard', h: 240, ...o }, (ctx, t) => note(ctx, t, { ...o, reveal: o.reveal ? o.reveal(t) : 1 })),
    Crumbs: (o = {}) => E({ in: 'pop', h: 120, ...o }, (ctx, t) => crumbs(ctx, t, o)),
    Button: (o = {}) => E({ in: 'popCard', h: 2 * (o.r ?? 70), ...o }, (ctx, t) => button(ctx, t, { ...o, clean: typeof o.clean === 'function' ? o.clean(t) : o.clean })),
    Bag: (o = {}) => E({ in: 'flip', h: 300, float: { amp: 8, period: 3.4 }, ...o }, (ctx, t) => { ctx.rotate(Math.sin(t * 0.9 + (o.seed ?? 0)) * 0.06); bag(ctx, t, o); }),
    Phone: (o = {}) => E({ in: 'popCard', h: 200, ...o }, (ctx, t) => phone(ctx, t, { ...o, ring: typeof o.ring === 'function' ? o.ring(t) : o.ring, lift: typeof o.lift === 'function' ? o.lift(t) : o.lift })),
    WallClock: (o = {}) => E({ in: 'none', h: 440, sfx: { in: false }, ...o }, (ctx, t) => wallClock(ctx, t, o)),
    Ship: (o = {}) => E({ h: 260, in: 'none', sfx: { in: false }, ...o }, (ctx, t) => ship(ctx, t, o)),
    Receipt: (o = {}) => E({ in: 'flip', h: 440, ...o }, (ctx, t) => receipt(ctx, t, { ...o, reveal: typeof o.reveal === 'function' ? o.reveal(t) : o.reveal })),
    Fabric: (o = {}) => E({ in: 'popCard', h: 230, ...o }, (ctx, t) => fabric(ctx, t, o)),
    Blueprint: (o = {}) => E({ in: 'none', h: 540, ...o }, (ctx, t) => blueprint(ctx, t, { ...o, unroll: typeof o.unroll === 'function' ? o.unroll(t) : o.unroll, sign: typeof o.sign === 'function' ? o.sign(t) : o.sign })),
    OldPhoto: (o = {}) => E({ in: 'swing', h: (o.h ?? 520) + 90, ...o }, (ctx, t) => oldPhoto(ctx, t, o)),
    CCTV: (o = {}) => E({ in: 'popCard', h: 560, ...o }, (ctx, t) => cctv(ctx, t, o)),
    Scope: (o = {}) => E({ in: 'popGlow', h: 520, ...o }, (ctx, t) => scope(ctx, t, o)),
    Brussels: (o = {}) => E({ in: 'rise', h: 540, ...o }, (ctx, t) => brusselsDome(ctx, t)),
    TF: (o = {}) => E({ in: 'flip', h: 320, hud: true, z: 85, ...o, onBake: (me, S, T) => { me._ta = o.ansAt !== undefined ? T(o.ansAt) : 1e9; } }, (ctx, t, me) => tfBoard(ctx, t, { ...o, ans: t >= me._ta ? o.ans : null, lit: clamp((t - me._ta) / 0.25) })),
    Rooster: (o = {}) => E({ in: 'popSmall', h: 80, ...o }, (ctx, t) => rooster(ctx, t, { ...o, wink: o.wink && (t % 2) < 0.3 })),
    Stamp: (o = {}) => E({ in: 'stamp', hud: o.hud ?? true, z: 91, h: 150, ...o }, ctx => { ctx.rotate(o.rot ?? -0.1); const w = K.measure(ctx, o.text, o.size ?? 96) + 70, h = (o.size ?? 96) * 1.35;
      rr(ctx, -w / 2, -h / 2, w, h, 18); ctx.fillStyle = 'rgba(255,255,255,.93)'; ctx.fill(); rr(ctx, -w / 2, -h / 2, w, h, 18); stroke(ctx, o.color ?? C.red, 10); rr(ctx, -w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 12); stroke(ctx, rgba(o.color ?? C.red, 0.5), 3); text(ctx, o.text, 0, 6, { size: o.size ?? 96, color: o.color ?? C.red, ow: 0, shadow: 0 }); }),
  };
}
