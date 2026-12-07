// art3.mjs — v2 characters and props with volume: soft key light from the upper left, ambient occlusion, rim light,
// no thick outlines. People (worker, scientist, tourist, dancer), coyote, Asian/African elephants, golden pagodas,
// a wooden 3D welcome sign, a realistic crane hook block with slings.
import { readFileSync } from 'node:fs';
const INDIA_RAW = JSON.parse(readFileSync(new URL('./india_outline.json', import.meta.url), 'utf8'));   // India outline, centred, height 1 (map projection)
// the north-east arm is cut off along x = XC (polygon clip), and the cut edge gets a ragged coast-like line
const INDIA = (() => { const XC = 0.17, out = [], P = INDIA_RAW, n = P.length;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ina = a[0] <= XC, inb = b[0] <= XC;
    if (ina) out.push(a); if (ina !== inb) { const t = (XC - a[0]) / (b[0] - a[0]); out.push([XC, a[1] + t * (b[1] - a[1]), 1]); } }
  const res = []; for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length]; res.push([a[0], a[1]]);
    if (a[2] && b[2]) { const k = Math.max(2, Math.round(Math.abs(b[1] - a[1]) / 0.012)); for (let j = 1; j < k; j++) { const u = j / k; res.push([XC - 0.004 - 0.012 * Math.abs(Math.sin(j * 2.3 + a[1] * 40)), a[1] + u * (b[1] - a[1])]); } } }
  return res; })();
export function makeArt3(K, A) {
  const { rr, circ, ell, rgba, mix, shade, clamp, TAU, rng } = K;
  const lin = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const rad = (ctx, x, y, r0, r1, stops, ox = 0, oy = 0) => { const g = ctx.createRadialGradient(x + ox, y + oy, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const vol = (ctx, base, x, y, r) => rad(ctx, x, y, r * 0.05, r * 1.15, [[0, shade(base, 0.28)], [0.55, base], [1, shade(base, -0.38)]], -r * 0.35, -r * 0.4);
  const edge = (ctx, col = 'rgba(30,20,20,.35)', w = 2) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  const shadow = (ctx, x, y, w, h = 12, a = 0.38) => { ctx.save(); ctx.filter = 'blur(7px)'; ell(ctx, x, y, w, h); ctx.fillStyle = `rgba(10,8,20,${a})`; ctx.fill(); ctx.restore(); };
  const ik = (sx, sy, hx, hy, L1, L2, dir) => { const dx = hx - sx, dy = hy - sy, d = Math.min(L1 + L2 - 0.5, Math.hypot(dx, dy)); const a0 = Math.atan2(dy, dx), ca = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d); const a = a0 + dir * Math.acos(clamp(ca, -1, 1)); return [sx + Math.cos(a) * L1, sy + Math.sin(a) * L1]; };
  /** a limb as a shaded cylinder: dark base stroke, mid stroke, highlight stroke offset to the light */
  const limb = (ctx, pts, w, col) => { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const path = () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); };
    path(); ctx.lineWidth = w + 5; ctx.strokeStyle = 'rgba(28,20,18,.55)'; ctx.stroke(); path(); ctx.lineWidth = w + 1; ctx.strokeStyle = shade(col, -0.3); ctx.stroke(); path(); ctx.lineWidth = w - 2; ctx.strokeStyle = col; ctx.stroke();
    ctx.save(); ctx.translate(-w * 0.18, -w * 0.18); path(); ctx.lineWidth = w * 0.4; ctx.strokeStyle = rgba(shade(col, 0.35), 0.75); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(w * 0.36, w * 0.1); path(); ctx.lineWidth = w * 0.12; ctx.strokeStyle = 'rgba(190,215,255,.32)'; ctx.stroke(); ctx.restore(); };   // cool rim light
  /** tapered limb (shoulder→wrist, hip→ankle): rounded ends, cylindrical shading across, light outline, cool rim light */
  const tlimb = (ctx, a, b, w0, w1, col) => { const dx = b[0] - a[0], dy = b[1] - a[1], L_ = Math.hypot(dx, dy) || 1, nx = -dy / L_, ny = dx / L_;
    const P_ = (e) => { ctx.beginPath(); ctx.moveTo(a[0] + nx * (w0 / 2 + e), a[1] + ny * (w0 / 2 + e)); ctx.quadraticCurveTo((a[0] + b[0]) / 2 + nx * ((w0 + w1) / 4 + e + 3), (a[1] + b[1]) / 2 + ny * ((w0 + w1) / 4 + e + 3), b[0] + nx * (w1 / 2 + e), b[1] + ny * (w1 / 2 + e));
      ctx.arc(b[0], b[1], w1 / 2 + e, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true); ctx.quadraticCurveTo((a[0] + b[0]) / 2 - nx * ((w0 + w1) / 4 + e), (a[1] + b[1]) / 2 - ny * ((w0 + w1) / 4 + e), a[0] - nx * (w0 / 2 + e), a[1] - ny * (w0 / 2 + e)); ctx.arc(a[0], a[1], w0 / 2 + e, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true); ctx.closePath(); };
    P_(2.5); ctx.fillStyle = 'rgba(28,20,18,.55)'; ctx.fill();
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; P_(0); ctx.fillStyle = lin(ctx, mx + nx * w0 * 0.6, my + ny * w0 * 0.6, mx - nx * w0 * 0.6, my - ny * w0 * 0.6, [[0, shade(col, -0.35)], [0.35, col], [0.62, shade(col, 0.22)], [0.85, shade(col, -0.05)], [1, shade(col, -0.3)]]); ctx.fill();
    ctx.save(); P_(0); ctx.clip(); ctx.strokeStyle = 'rgba(190,215,255,.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0] + nx * (w0 / 2 - 2), a[1] + ny * (w0 / 2 - 2)); ctx.lineTo(b[0] + nx * (w1 / 2 - 2), b[1] + ny * (w1 / 2 - 2)); ctx.stroke(); ctx.restore(); };
  const ball3 = (ctx, x, y, r, col) => { circ(ctx, x, y, r); ctx.fillStyle = vol(ctx, col, x, y, r); ctx.fill(); };

  // ======================================================================= PEOPLE (origin = feet, ≈ 560 tall at s = 1)
  const KINDS = {
    worker: { skin: '#d9a07a', top: '#ef6a1e', bottom: '#2c3550', shoes: '#2a201a', hair: '#4a2a1a', hairStyle: 'long', hat: 'hardhat' },
    lab: { skin: '#c98e66', top: '#3f63c8', bottom: '#30364e', shoes: '#1a1a20', hair: '#24160e', hairStyle: 'bun', glasses: true, coat: true },
    tourist: { skin: '#f0b898', top: '#20a89c', bottom: '#e6d2a0', shoes: '#8a5a3a', hair: '#d8d8d8', hairStyle: 'old', hat: 'sunhat', moustache: true, shorts: true },
    dancer: { skin: '#b9784a', top: '#ff3d7f', bottom: '#ff3d7f', shoes: '#b07a2a', hair: '#1a0e0a', hairStyle: 'bun', skirt: true, garland: true },
  };
  function person(ctx, t, o = {}, talk = 0) {
    const P = { ...(KINDS[o.kind] || KINDS.worker), ...o.look };
    const s = o.s ?? 1, f = o.flip ? -1 : 1; ctx.save(); ctx.scale(f * s, s);
    const skin = P.skin, ph = o.seed ?? 0;
    const sway = o.kind === 'dancer' ? Math.sin(t * 6.3 + ph) : 0, bob = (o.kind === 'dancer' ? Math.abs(sway) * 10 : Math.sin(t * 2.1 + ph) * 2);
    ctx.save(); ctx.filter = 'blur(10px)'; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(40, 0); ctx.lineTo(190, -40); ctx.lineTo(120, -46); ctx.closePath(); ctx.fillStyle = 'rgba(10,8,20,.22)'; ctx.fill(); ctx.restore();
    shadow(ctx, 6, 2, 78, 13);
    // ---- legs + shoes
    const hipY = -250 - bob * 0.3;
    for (const sx of [-1, 1]) { const dk = sx < 0 ? -0.08 : 0; const kx = sx * 26 + (o.kind === 'dancer' ? sx * sway * 8 : 0);
      if (P.skirt) { limb(ctx, [[sx * 20, hipY + 120], [kx, -16]], 26, shade(skin, dk)); }
      else if (P.shorts) { limb(ctx, [[sx * 24, hipY + 20], [sx * 26, -140]], 54, shade(P.bottom, dk)); limb(ctx, [[sx * 26, -120], [sx * 26, -18]], 30, shade(skin, dk)); }
      else { tlimb(ctx, [sx * 26, hipY + 10], [sx * 25, -130], 56, 44, shade(P.bottom, dk)); tlimb(ctx, [sx * 25, -136], [kx, -22], 44, 36, shade(P.bottom, dk)); }
      ell(ctx, kx + 10, -10, 30, 13); ctx.fillStyle = lin(ctx, 0, -24, 0, 2, [[0, shade(P.shoes, 0.35)], [1, shade(P.shoes, -0.3)]]); ctx.fill(); edge(ctx, 'rgba(20,14,10,.6)', 2.5); ell(ctx, kx + 2, -17, 12, 4); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
      ctx.beginPath(); rr(ctx, kx - 20, -5, 61, 6, 3); ctx.fillStyle = shade(P.shoes, -0.5); ctx.fill(); ctx.strokeStyle = rgba(shade(P.shoes, 0.6), 0.6); ctx.lineWidth = 1.4; for (const d of [0, 6]) { ctx.beginPath(); ctx.moveTo(kx + 4 + d, -20); ctx.lineTo(kx + 10 + d, -16); ctx.stroke(); } }
    ctx.translate(0, -bob);
    // ---- skirt (dancer): flared lehenga with hem
    if (P.skirt) { const sw = sway * 14; ctx.beginPath(); ctx.moveTo(-44, -250); ctx.quadraticCurveTo(-80 + sw, -120, -96 + sw, -40); ctx.quadraticCurveTo(0, -18 + Math.abs(sw), 96 + sw, -40); ctx.quadraticCurveTo(80 + sw, -120, 44, -250); ctx.closePath();
      ctx.fillStyle = lin(ctx, -96, 0, 96, 0, [[0, shade(P.bottom, 0.2)], [0.5, P.bottom], [1, shade(P.bottom, -0.35)]]); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-94 + sw, -44); ctx.quadraticCurveTo(0, -22 + Math.abs(sw), 94 + sw, -44); ctx.stroke(); for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-40 + k * 26, -240); ctx.quadraticCurveTo(-60 + k * 40 + sw, -130, -70 + k * 46 + sw, -50); ctx.strokeStyle = rgba(shade(P.bottom, -0.4), 0.35); ctx.lineWidth = 3; ctx.stroke(); } }
    // ---- torso
    const torso = () => { ctx.beginPath(); ctx.moveTo(-50, -245); ctx.quadraticCurveTo(-60, -340, -64, -440); ctx.quadraticCurveTo(-40, -478, 0, -480); ctx.quadraticCurveTo(40, -478, 64, -440); ctx.quadraticCurveTo(60, -340, 50, -245); ctx.quadraticCurveTo(0, -232, -50, -245); ctx.closePath(); };
    const breath = 1 + Math.sin(t * 1.9 + ph) * 0.012; ctx.save(); ctx.translate(0, -245); ctx.scale(1, breath); ctx.translate(0, 245);
    torso(); ctx.fillStyle = rad(ctx, 0, -360, 10, 150, [[0, shade(P.top, 0.22)], [0.6, P.top], [1, shade(P.top, -0.4)]], -40, -50); ctx.fill(); edge(ctx, 'rgba(28,20,18,.55)', 3);
    ctx.save(); torso(); ctx.clip();
    if (o.kind === 'worker') { for (const y of [-330, -290]) { ctx.fillStyle = '#e9eef4'; ctx.fillRect(-70, y, 140, 10); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(-70, y, 140, 3); } ctx.fillStyle = '#2a2d36'; ctx.fillRect(-3, -470, 6, 225); for (let y = -460; y < -260; y += 22) { ctx.fillStyle = '#c9ced8'; ctx.fillRect(-2, y, 4, 8); } }
    if (o.kind === 'tourist') { const r = rng(3); for (let i = 0; i < 18; i++) { ctx.save(); ctx.translate(-50 + r() * 100, -470 + r() * 220); ctx.rotate(r() * 6); ctx.fillStyle = r() < 0.5 ? '#ff7aa0' : '#ffe14a'; for (let k = 0; k < 5; k++) { ctx.rotate(TAU / 5); ell(ctx, 0, 6, 4, 8); ctx.fill(); } ctx.restore(); } }
    if (o.kind === 'dancer') { ctx.fillStyle = 'rgba(255,215,60,.85)'; ctx.fillRect(-70, -320, 140, 8); }
    ctx.fillStyle = lin(ctx, -64, 0, 64, 0, [[0, 'rgba(255,255,255,.12)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,20,.28)']]); ctx.fillRect(-70, -490, 140, 260);
    // fabric folds + side seams + hem shadow
    ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = 2.5; for (const [x0, y0, x1, y1] of [[-30, -300, -12, -260], [26, -320, 40, -262], [-44, -420, -36, -360]]) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 8, (y0 + y1) / 2, x1, y1); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(-70, -262, 140, 18);
    ctx.fillStyle = lin(ctx, 40, 0, 66, 0, [[0, 'rgba(190,215,255,0)'], [1, 'rgba(190,215,255,.35)']]); ctx.fillRect(40, -480, 30, 240);   // rim light
    ctx.fillStyle = rad(ctx, 0, -478, 4, 70, [[0, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(-70, -490, 140, 80);            // AO under the head
    for (const sx of [-1, 1]) { ctx.fillStyle = rad(ctx, sx * 56, -430, 2, 40, [[0, 'rgba(0,0,0,.3)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(sx * 56 - 40, -470, 80, 80); }   // armpits
    ctx.restore();
    // collar
    if (o.kind !== 'dancer') { ctx.beginPath(); ctx.moveTo(-30, -478); ctx.lineTo(0, -440); ctx.lineTo(30, -478); ctx.lineTo(16, -482); ctx.lineTo(0, -460); ctx.lineTo(-16, -482); ctx.closePath(); ctx.fillStyle = shade(P.coat ? '#ffffff' : P.top, P.coat ? -0.05 : -0.18); ctx.fill(); edge(ctx, 'rgba(28,20,18,.45)', 2); }
    ctx.restore();
    if (P.coat) { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 16, -478); ctx.quadraticCurveTo(sx * 66, -470, sx * 70, -420); ctx.quadraticCurveTo(sx * 72, -300, sx * 70, -200); ctx.lineTo(sx * 22, -196); ctx.quadraticCurveTo(sx * 30, -330, sx * 16, -478); ctx.closePath(); ctx.fillStyle = lin(ctx, sx * 16, 0, sx * 72, 0, sx < 0 ? [[0, '#e9eef5'], [1, '#ffffff']] : [[0, '#f4f7fb'], [1, '#c8d0dc']]); ctx.fill(); edge(ctx, 'rgba(90,100,120,.4)', 1.5); }
      rr(ctx, 26, -400, 28, 34, 4); ctx.fillStyle = '#e2e8f0'; ctx.fill(); ctx.fillStyle = '#2a6ad8'; ctx.fillRect(34, -410, 4, 22); }
    if (P.garland) { for (let k = 0; k <= 12; k++) { const a = Math.PI * 0.1 + k / 12 * Math.PI * 0.8; ball3(ctx, Math.cos(a) * 46, -470 + Math.sin(a) * 90, 9, k % 2 ? '#ff8a00' : '#ffc400'); } }
    for (const sx of [-1, 1]) { ctx.save(); ctx.filter = 'blur(6px)'; ctx.beginPath(); ell(ctx, sx * 46, -360, 14, 90); ctx.fillStyle = 'rgba(10,8,20,.22)'; ctx.fill(); ctx.restore(); }   // soft shadow the arms cast on the body
    // ---- arms (IK with natural elbows)
    const SH = [[-54, -448], [54, -448]]; const L1 = 100, L2 = 92;
    const gest = talk > 0.05 ? Math.sin(t * 5.5) : 0;
    const hand = sx => {
      if (o.kind === 'dancer') { const up = sx > 0 ? sway : -sway; return [sx * (78 + 14 * up), -640 - 20 * up]; }
      if (o.prop === 'icecream' && sx > 0) return [104, -290];
      if (sx > 0 && talk > 0.05) return [118 + gest * 8, -300 - gest * 14];
      if (talk > 0.05) return [sx * 80 + Math.sin(t * 3.1 + ph) * 6, -270 + Math.cos(t * 2.7) * 8];
      return [sx * 74 + Math.sin(t * 1.6 + ph + sx) * 4, -258 + Math.sin(t * 1.3 + ph) * 3];
    };
    for (const sx of [-1, 1]) { const [sx0, sy0] = SH[sx < 0 ? 0 : 1]; const [hx, hy] = hand(sx);
      const sleeve = P.coat ? '#f1f4f8' : (o.kind === 'tourist' || o.kind === 'dancer') ? skin : P.top;
      const mid = (k) => [sx0 + (hx - sx0) * k, sy0 + (hy - sy0) * k];
      if (o.kind === 'tourist' || o.kind === 'dancer') { tlimb(ctx, mid(0.28), [hx, hy], 26, 20, skin); tlimb(ctx, [sx0, sy0], mid(0.34), 46, 34, P.top); }
      else { tlimb(ctx, [sx0, sy0], [hx, hy], 44, 28, sleeve); ctx.fillStyle = rgba(shade(sleeve, -0.4), 0.5); const cf = mid(0.93); ctx.beginPath(); ell(ctx, cf[0], cf[1], 16, 6, Math.atan2(hy - sy0, hx - sx0) + Math.PI / 2); ctx.fill(); }
      if (o.kind === 'dancer') for (let k = 0; k < 3; k++) { const p = mid(0.86 - k * 0.05); ell(ctx, p[0], p[1], 13, 5); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke(); }
      { const ang_ = Math.atan2(hy - sy0, hx - sx0); ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang_ - Math.PI / 2);
        ctx.beginPath(); rr(ctx, -15, -6, 30, 34, 13); ctx.fillStyle = vol(ctx, skin, 0, 8, 22); ctx.fill(); edge(ctx, 'rgba(28,20,18,.5)', 2);
        ctx.beginPath(); ell(ctx, sx * -14, 4, 7, 12, sx * 0.5); ctx.fillStyle = shade(skin, -0.06); ctx.fill(); edge(ctx, 'rgba(28,20,18,.45)', 1.6);
        ctx.strokeStyle = rgba(shade(skin, -0.45), 0.5); ctx.lineWidth = 1.4; for (const dx of [-6, 1, 8]) { ctx.beginPath(); ctx.moveTo(dx, 18); ctx.lineTo(dx, 27); ctx.stroke(); } ctx.restore(); }
      if (sx > 0 && o.prop === 'icecream') { ctx.save(); ctx.translate(hx, hy - 6); ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(0, 40); ctx.closePath(); ctx.fillStyle = lin(ctx, -14, 0, 14, 0, [[0, '#e8b070'], [1, '#a8702e']]); ctx.fill(); ball3(ctx, 0, -12, 17, '#ffb8d0'); ball3(ctx, 6, -28, 13, '#fff2d0'); ctx.restore(); } }
    // ---- neck + head
    rr(ctx, -16, -500, 32, 34, 12); ctx.fillStyle = shade(skin, -0.22); ctx.fill(); edge(ctx, 'rgba(28,20,18,.4)', 2);
    const nod = talk > 0.05 ? Math.sin(t * 7) * 0.035 * clamp(talk * 2) : 0; ctx.save(); ctx.translate(0, -490); ctx.rotate(Math.sin(t * 0.9 + ph) * 0.04 + nod); ctx.translate(0, 490);
    const HY = -548, HX = 2;
    const headP = (e = 0) => { ctx.beginPath(); ctx.moveTo(HX, HY - 58 - e); ctx.bezierCurveTo(HX + 34 + e, HY - 58 - e, HX + 50 + e, HY - 30, HX + 49 + e, HY + 2); ctx.bezierCurveTo(HX + 48 + e, HY + 30, HX + 34 + e, HY + 52, HX + 14, HY + 60 + e); ctx.quadraticCurveTo(HX, HY + 64 + e, HX - 14, HY + 60 + e); ctx.bezierCurveTo(HX - 34 - e, HY + 52, HX - 48 - e, HY + 30, HX - 49 - e, HY + 2); ctx.bezierCurveTo(HX - 50 - e, HY - 30, HX - 34 - e, HY - 58 - e, HX, HY - 58 - e); ctx.closePath(); };
    if (P.hairStyle === 'long') { ctx.beginPath(); ctx.ellipse(HX, HY + 10, 58, 76, 0, Math.PI * 0.95, Math.PI * 2.05); ctx.fillStyle = vol(ctx, P.hair, HX, HY, 70); ctx.fill(); }
    for (const sx of [-1, 1]) { ell(ctx, HX + sx * 50, HY + 4, 10, 15); ctx.fillStyle = shade(skin, -0.1); ctx.fill(); ell(ctx, HX + sx * 51, HY + 4, 4, 8); ctx.fillStyle = shade(skin, -0.3); ctx.fill(); }
    headP(); ctx.fillStyle = rad(ctx, HX, HY, 6, 70, [[0, shade(skin, 0.18)], [0.6, skin], [1, shade(skin, -0.3)]], -16, -20); ctx.fill();
    ctx.save(); headP(); ctx.clip();
      for (const sx of [-1, 1]) { ctx.fillStyle = rad(ctx, HX + sx * 34, HY + 20, 2, 26, [[0, 'rgba(120,40,30,.10)'], [1, 'rgba(120,40,30,0)']]); ctx.fillRect(HX + sx * 34 - 26, HY - 6, 52, 52); }   // cheekbone shading ctx.fillStyle = lin(ctx, HX + 30, 0, HX + 52, 0, [[0, 'rgba(190,215,255,0)'], [1, 'rgba(190,215,255,.4)']]); ctx.fillRect(HX + 28, HY - 60, 26, 120);
      ctx.fillStyle = lin(ctx, 0, HY + 30, 0, HY + 58, [[0, 'rgba(60,20,10,0)'], [1, 'rgba(60,20,10,.22)']]); ctx.fillRect(HX - 52, HY + 30, 104, 30); ctx.restore();
    headP(); edge(ctx, 'rgba(28,20,18,.5)', 2.6);
    // hair cap
    if (P.hairStyle !== 'none') { ctx.save(); ell(ctx, HX, HY, 51, 59); ctx.clip(); ctx.beginPath(); if (P.hairStyle === 'old') { ell(ctx, HX - 46, HY - 6, 18, 26); ell(ctx, HX + 46, HY - 6, 18, 26); } else { ctx.ellipse(HX, HY - 52, 66, 44, 0, 0, TAU); } ctx.fillStyle = vol(ctx, P.hair, HX - 10, HY - 50, 70); ctx.fill(); ctx.restore();
      if (P.hairStyle === 'bun') { ball3(ctx, HX - 10, HY - 66, 22, P.hair); ctx.strokeStyle = rgba(shade(P.hair, 0.45), 0.4); ctx.lineWidth = 1.5; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(HX - 10, HY - 66, 8 + k * 3, -2.8 + k * 0.2, -1.2 + k * 0.1); ctx.stroke(); } }
      ctx.save(); ell(ctx, HX, HY, 51, 59); ctx.clip(); const hr = rng(ph * 7 + 3); ctx.lineCap = 'round';
      for (let k = 0; k < 26; k++) { const a0 = -2.9 + hr() * 1.9, r0 = 34 + hr() * 22; ctx.beginPath(); ctx.arc(HX - 6, HY - 6, r0, a0, a0 + 0.35 + hr() * 0.3); ctx.strokeStyle = hr() < 0.5 ? rgba(shade(P.hair, 0.55), 0.35) : rgba(shade(P.hair, -0.35), 0.45); ctx.lineWidth = 1.2 + hr() * 1.6; ctx.stroke(); }
      ctx.beginPath(); ctx.arc(HX - 8, HY - 18, 44, -2.5, -1.7); ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); }
    // cheeks, eyes, brows, nose, mouth
    for (const sx of [-1, 1]) { ell(ctx, HX + sx * 28, HY + 18, 11, 7); ctx.fillStyle = 'rgba(240,110,110,.22)'; ctx.fill(); }
    const blink = ((t + ph * 0.7) % 3.7) < 0.1 ? 0.12 : 1;
    for (const sx of [-1, 1]) { const ex = HX + sx * 19, ey = HY - 4; ell(ctx, ex, ey, 10, 7 * blink); ctx.fillStyle = lin(ctx, 0, ey - 7, 0, ey + 7, [[0, '#e8e2dc'], [1, '#ffffff']]); ctx.fill();
      if (blink > 0.5) { ctx.save(); ell(ctx, ex, ey, 10, 7); ctx.clip(); circ(ctx, ex + 1, ey + 0.5, 5.8); ctx.fillStyle = rad(ctx, ex + 1, ey + 0.5, 1, 6, [[0, '#8a5a2e'], [0.7, P.eyes ?? '#5a3418'], [1, '#2a160a']]); ctx.fill(); circ(ctx, ex + 1, ey + 0.5, 2.6); ctx.fillStyle = '#0c0806'; ctx.fill(); circ(ctx, ex - 1.2, ey - 2, 1.7); ctx.fillStyle = '#fff'; ctx.fill();
        ctx.fillStyle = 'rgba(80,40,30,.25)'; ctx.fillRect(ex - 11, ey - 8, 22, 4); ctx.restore(); }
      ctx.beginPath(); ctx.ellipse(ex, ey, 10.5, 7.5 * blink, 0, Math.PI * 1.02, TAU * 0.99); ctx.strokeStyle = 'rgba(30,14,8,.9)'; ctx.lineWidth = 3; ctx.stroke();
      if (blink > 0.5) { ctx.lineWidth = 1.6; for (const k of [0.15, 0.45, 0.8]) { const a = Math.PI * (1.05 + k * 0.9), px = ex + Math.cos(a) * 10.5, py = ey + Math.sin(a) * 7.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + sx * 3 * (k - 0.3), py - 4); ctx.stroke(); } }
      ctx.beginPath(); ctx.ellipse(ex, ey + 1, 9, 6 * blink, 0, 0.2, Math.PI - 0.2); ctx.strokeStyle = rgba(shade(skin, -0.35), 0.5); ctx.lineWidth = 1.4; ctx.stroke();
      const lift_ = talk > 0.05 ? 3 + Math.sin(t * 4) * 2 : 0; ctx.beginPath(); ctx.moveTo(ex - 11, ey - 15 - lift_); ctx.quadraticCurveTo(ex, ey - 20 - lift_ * 1.3, ex + 11, ey - 15 - lift_); ctx.strokeStyle = P.hairStyle === 'old' ? '#a8a8a8' : shade(P.hair, 0.05); ctx.lineWidth = 4.2; ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(HX + 3, HY - 4); ctx.quadraticCurveTo(HX + 11, HY + 12, HX + 8, HY + 20); ctx.lineTo(HX + 2, HY + 20); ctx.quadraticCurveTo(HX + 6, HY + 8, HX + 1, HY - 4); ctx.closePath(); ctx.fillStyle = rgba(shade(skin, -0.35), 0.35); ctx.fill();   // shadow side of the nose
    ctx.beginPath(); ell(ctx, HX - 1, HY + 4, 3, 10); ctx.fillStyle = rgba('#ffffff', 0.22); ctx.fill();   // bridge highlight
    ctx.beginPath(); ell(ctx, HX + 1, HY + 18, 8, 6); ctx.fillStyle = rad(ctx, HX + 1, HY + 18, 1, 9, [[0, shade(skin, 0.12)], [1, shade(skin, -0.12)]], -3, -3); ctx.fill(); ctx.beginPath(); circ(ctx, HX - 1, HY + 16, 2); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
    ctx.beginPath(); ctx.arc(HX + 1, HY + 18, 9, 0.4, Math.PI - 0.4); ctx.strokeStyle = rgba(shade(skin, -0.45), 0.55); ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ell(ctx, HX - 12, HY - 34, 18, 7, -0.2); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();   // forehead highlight
    const a = clamp(talk);
    if (a > 0.06) { ell(ctx, HX, HY + 34, 11, 3 + a * 10); ctx.fillStyle = '#5a1420'; ctx.fill(); ell(ctx, HX, HY + 34 + a * 6, 7, 2 + a * 3); ctx.fillStyle = '#e06a7a'; ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(HX - 13, HY + 33); ctx.quadraticCurveTo(HX - 5, HY + 29, HX, HY + 31); ctx.quadraticCurveTo(HX + 5, HY + 29, HX + 13, HY + 33); ctx.quadraticCurveTo(HX, HY + 42, HX - 13, HY + 33); ctx.fillStyle = lin(ctx, 0, HY + 29, 0, HY + 41, [[0, shade(skin, -0.32)], [1, shade(skin, -0.12)]]); ctx.fill();
      ctx.beginPath(); ctx.moveTo(HX - 13, HY + 33); ctx.quadraticCurveTo(HX, HY + 36, HX + 13, HY + 33); ctx.strokeStyle = 'rgba(90,30,30,.8)'; ctx.lineWidth = 2; ctx.stroke(); }
    if (P.moustache) { ctx.beginPath(); ctx.moveTo(HX - 20, HY + 27); ctx.quadraticCurveTo(HX, HY + 14, HX + 20, HY + 27); ctx.quadraticCurveTo(HX, HY + 32, HX - 20, HY + 27); ctx.fillStyle = lin(ctx, 0, HY + 14, 0, HY + 32, [[0, '#ffffff'], [1, '#b8b8b8']]); ctx.fill(); }
    if (P.glasses) { ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = 3.2; for (const sx of [-1, 1]) { rr(ctx, HX + sx * 19 - 15, HY - 15, 30, 23, 9); ctx.stroke(); rr(ctx, HX + sx * 19 - 15, HY - 15, 30, 23, 9); ctx.fillStyle = 'rgba(200,235,255,.18)'; ctx.fill(); } ctx.beginPath(); ctx.moveTo(HX - 4, HY - 5); ctx.lineTo(HX + 4, HY - 5); ctx.stroke(); }
    // hats
    if (P.hat === 'hardhat') { ctx.beginPath(); ctx.ellipse(HX, HY - 32, 58, 48, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = rad(ctx, HX, HY - 50, 6, 70, [[0, '#fff09a'], [0.5, '#f2c21c'], [1, '#b8860b']], -20, -20); ctx.fill(); ell(ctx, HX, HY - 32, 68, 11); ctx.fillStyle = lin(ctx, 0, HY - 42, 0, HY - 22, [[0, '#f8d23a'], [1, '#a87a08']]); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(ctx, HX - 6, HY - 76, 12, 42, 6); ctx.fill(); }
    if (P.hat === 'explorer') { ell(ctx, HX, HY - 34, 80, 16); ctx.fillStyle = lin(ctx, 0, HY - 50, 0, HY - 18, [[0, '#e8d6a8'], [1, '#a88e5a']]); ctx.fill(); edge(ctx, 'rgba(60,40,20,.5)', 2); ctx.beginPath(); ctx.ellipse(HX, HY - 40, 54, 50, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = rad(ctx, HX - 14, HY - 70, 6, 70, [[0, '#fbeccc'], [0.55, '#dcc596'], [1, '#9a8050']], -20, -20); ctx.fill(); edge(ctx, 'rgba(60,40,20,.5)', 2); ctx.fillStyle = '#6a4a28'; ctx.fillRect(HX - 54, HY - 50, 108, 9); circ(ctx, HX, HY - 92, 6); ctx.fillStyle = '#c8b080'; ctx.fill(); }
    if (P.hat === 'sunhat') { ell(ctx, HX, HY - 38, 82, 17); ctx.fillStyle = lin(ctx, 0, HY - 55, 0, HY - 20, [[0, '#f6ecc8'], [1, '#c8b480']]); ctx.fill(); ctx.beginPath(); ctx.ellipse(HX, HY - 42, 48, 36, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = vol(ctx, '#efe2b8', HX, HY - 60, 50); ctx.fill(); ctx.fillStyle = '#2a6ad8'; ctx.fillRect(HX - 48, HY - 52, 96, 10); }
    if (P.hat === 'cap') { ctx.beginPath(); ctx.ellipse(HX, HY - 30, 56, 40, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = rad(ctx, HX, HY - 50, 6, 70, [[0, shade(P.capCol ?? '#2a3a6a', 0.3)], [0.6, P.capCol ?? '#2a3a6a'], [1, shade(P.capCol ?? '#2a3a6a', -0.4)]], -14, -16); ctx.fill();
      ctx.beginPath(); ctx.ellipse(HX + 34, HY - 30, 44, 11, -0.08, 0, Math.PI * 2); ctx.fillStyle = shade(P.capCol ?? '#2a3a6a', -0.45); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(HX - 14, HY - 58, 28, 12); }
    if (o.snow) { ctx.save(); ctx.beginPath(); ctx.ellipse(HX, HY - (P.hat ? 78 : 62), P.hat === 'sunhat' ? 50 : 42, 12, 0, Math.PI, 0); ctx.fillStyle = 'rgba(250,252,255,.95)'; ctx.fill(); ctx.restore(); }
    for (const sx of [-1, 1]) { ell(ctx, HX + sx * 4 + 2, HY + 20, 2.2, 1.6); ctx.fillStyle = rgba(shade(skin, -0.5), 0.6); ctx.fill(); }
    ctx.restore();   // head tilt
    ctx.restore(); }

  // ======================================================================= COYOTE (origin = ground; sitting ≈ 330 tall)
  // o.stand 0..1 (sit → stand), o.walk = walk phase (radians) or false. One solid body, dark contact edge, rim light.
  function coyote(ctx, t, o = {}, talk = 0) {
    const f = o.flip ? -1 : 1, s = o.s ?? 1; ctx.save(); ctx.scale(f * s, s);
    const COAT = '#9a7d5c', BACK = '#6e5a46', TAWNY = '#b8875a', LEG = '#b07848', CREAM = '#f0e4cc', DARK = '#2a1e14';
    const u = clamp(o.stand ?? (o.sit === false ? 1 : 0)), ue = u * u * (3 - 2 * u);
    const walking = o.walk !== undefined && o.walk !== false, ph = walking ? o.walk : 0, amp = walking ? 1 : 0;
    const L = (a, b2, k) => a + (b2 - a) * k;
    const EDGE = 'rgba(26,16,8,.62)';
    const solid = (fill, w = 3) => { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = w; ctx.strokeStyle = EDGE; ctx.stroke(); };
    const bob = walking ? Math.abs(Math.sin(ph)) * -5 : 0;
    // skeleton
    const SH = [L(44, 52, ue), L(-196, -168, ue) + bob], HP = [L(-62, -92, ue), L(-58, -164, ue) + bob];
    shadow(ctx, L(-20, -20, ue), 2, L(150, 170, ue), 15, 0.45);
    // tapered limb segment with round ends; dark contact edge first, then fill, then a soft highlight
    const seg = (a, b2, wa, wb, col) => { const dx = b2[0] - a[0], dy = b2[1] - a[1], L_ = Math.hypot(dx, dy) || 1, nx = -dy / L_, ny = dx / L_;
      const poly_ = (ea) => { ctx.beginPath(); ctx.moveTo(a[0] + nx * (wa / 2 + ea), a[1] + ny * (wa / 2 + ea)); ctx.lineTo(b2[0] + nx * (wb / 2 + ea), b2[1] + ny * (wb / 2 + ea)); ctx.arc(b2[0], b2[1], wb / 2 + ea, Math.atan2(ny, nx), Math.atan2(-ny, -nx)); ctx.lineTo(a[0] - nx * (wa / 2 + ea), a[1] - ny * (wa / 2 + ea)); ctx.arc(a[0], a[1], wa / 2 + ea, Math.atan2(-ny, -nx), Math.atan2(ny, nx)); ctx.closePath(); };
      poly_(2); ctx.fillStyle = EDGE; ctx.fill(); poly_(0); ctx.fillStyle = lin(ctx, a[0] - wa, 0, a[0] + wa, 0, [[0, shade(col, 0.18)], [0.6, col], [1, shade(col, -0.25)]]); ctx.fill(); };
    const paw = (p, col, lift) => { ctx.beginPath(); ell(ctx, p[0] + 8, p[1] - 5 - lift, 15, 7.5); solid(shade(col, -0.15), 2.5); ctx.strokeStyle = rgba(DARK, 0.55); ctx.lineWidth = 1.6; for (const dx of [6, 12, 18]) { ctx.beginPath(); ctx.moveTo(p[0] + dx, p[1] - 1 - lift); ctx.lineTo(p[0] + dx - 1, p[1] - 7 - lift); ctx.stroke(); } };
    // fluffy silhouette: little fur tufts along a cubic bezier, pointing to one side (side = +1 left normal, -1 right)
    const bzP = (P0, P1, P2, P3, u) => { const m = 1 - u; return [m * m * m * P0[0] + 3 * m * m * u * P1[0] + 3 * m * u * u * P2[0] + u * u * u * P3[0], m * m * m * P0[1] + 3 * m * m * u * P1[1] + 3 * m * u * u * P2[1] + u * u * u * P3[1]]; };
    const tufts = (P0, P1, P2, P3, n, len_, col, side, seed) => { const r = rng(seed); ctx.fillStyle = col; for (let i = 0; i < n; i++) { const u0 = (i + 0.15) / n, u1 = (i + 0.85) / n, a = bzP(P0, P1, P2, P3, u0), b2 = bzP(P0, P1, P2, P3, u1), m = bzP(P0, P1, P2, P3, (u0 + u1) / 2);
      const dx = b2[0] - a[0], dy = b2[1] - a[1], L_ = Math.hypot(dx, dy) || 1, nx = dy / L_ * side, ny = -dx / L_ * side, l = len_ * (0.6 + r() * 0.7);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(m[0] + nx * l + dx * 0.25, m[1] + ny * l + dy * 0.25); ctx.lineTo(b2[0], b2[1]); ctx.closePath(); ctx.fill(); } };
    // front leg: shoulder → elbow (just behind) → wrist → paw; nearly straight like a dog's
    const frontLeg = (S, px, lift, col) => { const P = [px, -lift], E_ = [S[0] - 6, S[1] + 64], W_ = [px + 2, -lift - 26];
      ctx.beginPath(); ell(ctx, S[0] + 2, S[1] + 34, 24, 40); ctx.fillStyle = col; ctx.fill();
      seg(E_, W_, 22, 13, col); seg(W_, P, 13, 11, col); paw(P, col, 0); };
    // hind leg: hip (thigh) → stifle (forward) → hock (backward) → paw
    const hindLeg = (Hp, px, lift, col) => { const P = [px, -lift], K_ = [Hp[0] + 22, Hp[1] + 62], J_ = [px - 24, -lift - 48];
      ctx.beginPath(); ell(ctx, Hp[0] + 8, Hp[1] + 30, 36, 50, 0.25); ctx.fillStyle = lin(ctx, Hp[0] - 30, 0, Hp[0] + 40, 0, [[0, shade(col, 0.1)], [1, shade(col, -0.2)]]); ctx.fill();
      seg(K_, J_, 24, 13, col); seg(J_, P, 12, 10, col); paw(P, col, 0); };
    const gait = (off) => { const a = ph + off; return [Math.sin(a) * 30 * amp, Math.max(0, Math.cos(a)) * 20 * amp]; };
    // far legs (darker)
    { const [fx, fl] = gait(Math.PI); frontLeg([SH[0] - 8, SH[1]], SH[0] + fx, fl, shade(LEG, -0.28)); }
    if (ue > 0.35) { const [fx, fl] = gait(0.6); hindLeg([HP[0] - 6, HP[1]], HP[0] + 6 + fx, fl, shade(LEG, -0.28)); }
    // tail: lies on the ground behind when sitting, hangs back-down with a wag when standing
    { const wag = Math.sin(t * (walking ? 9 : 4)) * (walking ? 0.18 : 0.1); ctx.save(); ctx.translate(HP[0] - 34, HP[1] + 10); ctx.rotate(L(0.25, 0.75, ue) + wag);
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.bezierCurveTo(-50, -18, -100, -4, -150, 18); ctx.bezierCurveTo(-142, 34, -100, 34, -60, 24); ctx.bezierCurveTo(-30, 20, -10, 18, 0, 16); ctx.closePath();
      solid(lin(ctx, 0, 0, -150, 0, [[0, COAT], [0.55, BACK], [0.8, shade(BACK, -0.2)], [0.86, DARK], [1, DARK]]));
      tufts([0, -14], [-50, -18], [-100, -4], [-150, 18], 10, 9, BACK, 1, 31); tufts([-142, 34], [-100, 34], [-60, 24], [0, 16], 8, 7, shade(COAT, -0.1), 1, 32);
      ctx.fillStyle = DARK; ctx.beginPath(); ell(ctx, -146, 24, 12, 9); ctx.fill();
      ctx.restore(); }
    // body: chest + barrel + haunch as one hull
    { const dx = SH[0] - HP[0], dy = SH[1] - HP[1], ang = Math.atan2(dy, dx), len = Math.hypot(dx, dy);
      ctx.save(); ctx.translate(HP[0], HP[1]); ctx.rotate(ang);
      const th = L(54, 46, ue);
      ctx.beginPath(); ctx.moveTo(-20, -th * 0.9); ctx.bezierCurveTo(len * 0.35, -th * 1.15, len * 0.7, -th * 1.05, len + 26, -th * 0.6);
      ctx.bezierCurveTo(len + 58, -th * 0.1, len + 50, th * 1.0, len + 6, th * 1.05); ctx.bezierCurveTo(len * 0.6, th * 0.95, len * 0.3, th * 0.8, 0, th * 1.1);
      ctx.bezierCurveTo(-50, th * 1.1, -66, -th * 0.6, -20, -th * 0.9); ctx.closePath();
      ctx.save(); ctx.lineWidth = 3.5; ctx.strokeStyle = EDGE; ctx.stroke(); ctx.restore();
      ctx.fillStyle = lin(ctx, 0, -th * 1.1, 0, th * 1.1, [[0, BACK], [0.35, COAT], [0.75, TAWNY], [1, shade(CREAM, -0.08)]]); ctx.fill();
      ctx.save(); ctx.clip(); const r = rng(11); ctx.lineWidth = 1.5; for (let i = 0; i < 140; i++) { const x = -60 + r() * (len + 110), y = -th * 1.1 + r() * th * 2.2; ctx.strokeStyle = r() < 0.5 ? rgba(DARK, 0.18) : rgba('#ffffff', 0.12); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 4); ctx.stroke(); }
        ctx.fillStyle = rgba('#ffffff', 0.14); ell(ctx, len * 0.45, -th * 0.7, len * 0.45, th * 0.25); ctx.fill();   // rim light along the back
        ctx.fillStyle = rgba(DARK, 0.22); ell(ctx, len * 0.45, th * 1.0, len * 0.5, th * 0.35); ctx.fill(); ctx.restore();   // belly occlusion
      tufts([-20, -th * 0.9], [len * 0.35, -th * 1.15], [len * 0.7, -th * 1.05], [len + 26, -th * 0.6], 16, 8, BACK, 1, 33);
      tufts([len + 6, th * 1.05], [len * 0.6, th * 0.95], [len * 0.3, th * 0.8], [0, th * 1.1], 12, 6, shade(CREAM, -0.12), 1, 34);
      ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = rad(ctx, len * 0.3, -th * 0.6, 4, len, [[0, 'rgba(255,240,210,.55)'], [1, 'rgba(255,240,210,0)']]); ctx.beginPath(); ell(ctx, len * 0.4, 0, len * 0.8, th * 1.4); ctx.fill(); ctx.restore();
      ctx.restore(); }
    // haunch (big when sitting) + hind foot
    if (ue < 0.999) { ctx.save(); ctx.globalAlpha *= 1 - clamp((ue - 0.55) / 0.45);
      seg([HP[0] + 2, -26], [HP[0] + 56, -12], 22, 15, shade(LEG, -0.08)); paw([HP[0] + 58, 0], LEG, 0);   // folded hock + foot resting on the ground
      ctx.beginPath(); ctx.moveTo(HP[0] - 52, HP[1] + 40); ctx.bezierCurveTo(HP[0] - 62, HP[1] - 30, HP[0] - 10, HP[1] - 62, HP[0] + 38, HP[1] - 36); ctx.bezierCurveTo(HP[0] + 70, HP[1] - 14, HP[0] + 62, HP[1] + 40, HP[0] + 30, HP[1] + 50); ctx.closePath();
      solid(rad(ctx, HP[0] + 2, HP[1] - 6, 6, 74, [[0, shade(COAT, 0.06)], [0.55, shade(COAT, -0.06)], [1, shade(BACK, -0.1)]], -22, -24));
      tufts([HP[0] - 52, HP[1] + 40], [HP[0] - 62, HP[1] - 30], [HP[0] - 10, HP[1] - 62], [HP[0] + 38, HP[1] - 36], 12, 7, BACK, 1, 35);
      ctx.strokeStyle = rgba(DARK, 0.25); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(HP[0] + 6, HP[1] + 2, 34, -2.4, -0.4); ctx.stroke(); ctx.restore(); }
    if (ue > 0.35) { const [fx, fl] = gait(0.6 + Math.PI); hindLeg(HP, HP[0] + 16 + fx, fl, LEG); }
    // near front leg
    { const [fx, fl] = gait(0); frontLeg(SH, SH[0] + 10 + fx, fl, LEG); }
    // chest bib
    ctx.beginPath(); ctx.moveTo(SH[0] - 4, SH[1] - 34); ctx.bezierCurveTo(SH[0] + 46, SH[1] - 20, SH[0] + 44, SH[1] + 40, SH[0] + 18, SH[1] + 58); ctx.bezierCurveTo(SH[0] + 2, SH[1] + 30, SH[0] - 8, SH[1] - 4, SH[0] - 4, SH[1] - 34); ctx.fillStyle = lin(ctx, 0, SH[1] - 34, 0, SH[1] + 58, [[0, CREAM], [1, shade(CREAM, -0.14)]]); ctx.fill();
    // neck + head
    const hx = SH[0] + L(18, 62, ue), hy = SH[1] + L(-86, -58, ue);
    ctx.beginPath(); ctx.moveTo(SH[0] - 30, SH[1] - 10); ctx.quadraticCurveTo(hx - 40, hy - 10, hx - 10, hy - 26); ctx.lineTo(hx + 24, hy + 14); ctx.quadraticCurveTo(SH[0] + 40, SH[1] - 10, SH[0] + 30, SH[1] + 20); ctx.closePath();
    ctx.fillStyle = lin(ctx, hx - 40, hy - 26, SH[0] + 30, SH[1] + 20, [[0, BACK], [0.5, COAT], [1, TAWNY]]); ctx.fill();
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(L(-0.05, 0.12, ue) + (walking ? Math.sin(ph * 2) * 0.03 : 0));
    for (const [ex, c] of [[-16, BACK], [20, COAT]]) { ctx.beginPath(); ctx.moveTo(ex - 16, -16); ctx.quadraticCurveTo(ex - 6, -60, ex + 2, -82); ctx.quadraticCurveTo(ex + 12, -50, ex + 17, -12); ctx.closePath(); solid(c, 2.5); ctx.beginPath(); ctx.moveTo(ex - 7, -20); ctx.quadraticCurveTo(ex, -54, ex + 2, -68); ctx.quadraticCurveTo(ex + 8, -44, ex + 9, -18); ctx.closePath(); ctx.fillStyle = '#d8b09a'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-40, 6); ctx.bezierCurveTo(-46, -40, -10, -48, 20, -40); ctx.bezierCurveTo(50, -32, 70, -10, 104, 8); ctx.bezierCurveTo(108, 18, 100, 24, 90, 24); ctx.bezierCurveTo(60, 26, 30, 34, 0, 40); ctx.bezierCurveTo(-24, 40, -38, 28, -40, 6); ctx.closePath();
    solid(rad(ctx, 0, -10, 6, 110, [[0, shade(COAT, 0.22)], [0.55, COAT], [1, BACK]], -10, -20));
    const jaw = clamp(talk) * 16;
    ctx.beginPath(); ctx.moveTo(40, 22); ctx.bezierCurveTo(60, 26 + jaw, 84, 26 + jaw, 98, 22 + jaw); ctx.bezierCurveTo(80, 36 + jaw, 50, 40 + jaw * 0.6, 28, 36); ctx.closePath(); ctx.fillStyle = shade(CREAM, -0.08); ctx.fill();
    if (jaw > 2) { ctx.beginPath(); ctx.moveTo(44, 22); ctx.lineTo(96, 20); ctx.lineTo(96, 20 + jaw); ctx.lineTo(44, 24 + jaw * 0.5); ctx.closePath(); ctx.fillStyle = '#5a1420'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(40, 4); ctx.bezierCurveTo(70, 6, 90, 10, 104, 8); ctx.bezierCurveTo(96, 20, 70, 22, 40, 22); ctx.closePath(); ctx.fillStyle = lin(ctx, 40, 4, 40, 22, [[0, CREAM], [1, shade(CREAM, -0.2)]]); ctx.fill();
    ctx.beginPath(); ell(ctx, 103, 10, 8, 6); ctx.fillStyle = rad(ctx, 103, 10, 1, 9, [[0, '#4a3a30'], [1, '#0e0a08']], -2, -2); ctx.fill();
    const blink = ((t + 0.7) % 3.3) < 0.1 ? 0.15 : 1;
    for (const [ex, ey] of [[14, -14], [42, -10]]) { ctx.beginPath(); ell(ctx, ex, ey, 8, 6 * blink); ctx.fillStyle = rad(ctx, ex, ey, 1, 9, [[0, '#ffe066'], [1, '#c88a10']]); ctx.fill(); if (blink > 0.5) { ctx.beginPath(); ell(ctx, ex + 1.5, ey, 2.4, 5); ctx.fillStyle = '#120a06'; ctx.fill(); ctx.beginPath(); circ(ctx, ex - 2, ey - 2, 1.6); ctx.fillStyle = '#fff'; ctx.fill(); } ctx.beginPath(); ctx.ellipse(ex, ey, 9, 7, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.strokeStyle = DARK; ctx.lineWidth = 2.2; ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-36, 10); ctx.lineTo(-48, 26); ctx.lineTo(-30, 22); ctx.lineTo(-38, 40); ctx.lineTo(-16, 32); ctx.lineTo(-10, 40); ctx.closePath(); ctx.fillStyle = CREAM; ctx.fill();
    ctx.beginPath(); circ(ctx, 101, 7, 2.2); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill();
    ctx.strokeStyle = 'rgba(40,30,20,.55)'; ctx.lineWidth = 1.2; for (const [a, l] of [[-0.18, 34], [0, 38], [0.2, 32]]) { ctx.beginPath(); ctx.moveTo(84, 18); ctx.lineTo(84 + Math.cos(a) * l, 18 + Math.sin(a) * l); ctx.stroke(); }
    ctx.strokeStyle = rgba(CREAM, 0.8); ctx.lineWidth = 1.4; for (const ex of [-16, 20]) for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(ex + 1 + k * 2, -22); ctx.lineTo(ex - 3 + k * 3, -44 - k * 3); ctx.stroke(); }
    ctx.restore(); ctx.restore(); }

  // ======================================================================= ELEPHANT (one body, origin = feet, ≈ 400 tall). o.african, o.dance, o.trunkUp, o.garland, o.rider, o.claqueta
  function elephant(ctx, t, o = {}) {
    const s = o.s ?? 1, f = o.flip ? -1 : 1; ctx.save(); ctx.scale(f * s, s);
    const COL = o.african ? '#8e8e96' : '#85808a', D = shade(COL, -0.35), L = shade(COL, 0.25);
    const d = o.dance ? Math.sin(t * 6) : 0, bob = o.dance ? Math.abs(d) * 10 : Math.sin(t * 1.4) * 2;
    shadow(ctx, 0, 4, 210, 18, 0.45);
    const leg = (x, ph, near) => { const a = o.dance ? Math.sin(t * 6 + ph) * 0.14 : 0; ctx.save(); ctx.translate(x, -150); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(-34, 80, -30, 148); ctx.lineTo(30, 148); ctx.quadraticCurveTo(34, 80, 30, 0); ctx.closePath();
      ctx.fillStyle = lin(ctx, -30, 0, 30, 0, near ? [[0, L], [0.5, COL], [1, D]] : [[0, COL], [1, shade(D, -0.2)]]); ctx.fill();
      ctx.strokeStyle = rgba('#2a2830', 0.18); ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-26, 40 + k * 22); ctx.quadraticCurveTo(0, 46 + k * 22, 26, 40 + k * 22); ctx.stroke(); }
      for (let k = 0; k < 3; k++) { ell(ctx, -16 + k * 16, 145, 9, 5); ctx.fillStyle = '#ece4d6'; ctx.fill(); } ctx.restore(); };
    leg(-110, 1, false); leg(85, 2.5, false);
    ctx.translate(0, -bob);
    // body
    ctx.beginPath(); ctx.moveTo(-175, -150); ctx.bezierCurveTo(-200, -260, -140, o.african ? -320 : -340, -40, -335); ctx.bezierCurveTo(60, -332, 130, -300, 150, -240); ctx.bezierCurveTo(165, -190, 150, -140, 120, -120); ctx.bezierCurveTo(40, -100, -100, -100, -175, -150); ctx.closePath();
    ctx.fillStyle = rad(ctx, -30, -240, 20, 260, [[0, L], [0.55, COL], [1, D]], -40, -60); ctx.fill();
    ctx.save(); ctx.clip(); ell(ctx, -20, -112, 190, 30); ctx.fillStyle = 'rgba(20,16,30,.22)'; ctx.fill();
    ctx.strokeStyle = rgba('#2a2830', 0.12); ctx.lineWidth = 2; for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.moveTo(-150 + k * 32, -140); ctx.quadraticCurveTo(-140 + k * 32, -210, -150 + k * 32, -290); ctx.stroke(); } ctx.restore();
    ctx.beginPath(); ctx.moveTo(-178, -220); ctx.quadraticCurveTo(-205, -200 + Math.sin(t * 3) * 8, -200, -150); ctx.strokeStyle = D; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
    // head
    ctx.save(); ctx.translate(150, -260); ctx.rotate(o.dance ? d * 0.07 : 0);
    ctx.beginPath(); ctx.ellipse(10, -6, 82, 88, 0, 0, TAU); ctx.fillStyle = rad(ctx, 10, -6, 10, 100, [[0, L], [0.6, COL], [1, D]], -24, -40); ctx.fill();
    if (!o.african) for (const dx of [-14, 34]) { ctx.beginPath(); ctx.ellipse(dx, -78, 32, 22, 0, Math.PI, 0); ctx.fillStyle = shade(COL, 0.16); ctx.fill(); }
    // ear
    ctx.beginPath(); if (o.african) { ctx.moveTo(-36, -76); ctx.bezierCurveTo(-180, -140, -200, 70, -60, 80); ctx.quadraticCurveTo(-26, 26, -36, -76); } else { ctx.moveTo(-30, -56); ctx.bezierCurveTo(-100, -70, -112, 22, -68, 58); ctx.lineTo(-50, 92); ctx.quadraticCurveTo(-24, 30, -30, -56); }
    ctx.fillStyle = lin(ctx, -150, 0, -20, 0, [[0, D], [0.7, COL], [1, L]]); ctx.fill(); ctx.strokeStyle = rgba('#2a2830', 0.25); ctx.lineWidth = 2; ctx.stroke();
    if (o.garland) for (let k = 0; k < 9; k++) ball3(ctx, -36 + k * 11, 66 + Math.sin(k / 8 * Math.PI) * 26, 9, k % 2 ? '#ff8a00' : '#ffc400');
    // eye
    ell(ctx, 44, -24, 8, 9); ctx.fillStyle = '#1a1418'; ctx.fill(); circ(ctx, 42, -27, 2.6); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); ctx.arc(44, -24, 15, Math.PI * 1.1, Math.PI * 1.8); ctx.strokeStyle = rgba('#2a2830', 0.5); ctx.lineWidth = 3; ctx.stroke();
    // tusk
    if (o.tusk !== false) { ctx.beginPath(); ctx.moveTo(52, 40); ctx.quadraticCurveTo(96, 62, 114, 38); ctx.quadraticCurveTo(92, 48, 60, 28); ctx.closePath(); ctx.fillStyle = lin(ctx, 52, 30, 114, 50, [[0, '#f6efe0'], [1, '#c8bca4']]); ctx.fill(); }
    // trunk: tapered filled shape along a curve, with ring wrinkles
    const up = o.trunkUp ? 1 : o.dance ? (d * 0.5 + 0.5) : 0.15 + 0.1 * Math.sin(t * 1.3);
    const P0 = [62, 6], P1 = [124, 30 - up * 60], P2 = [118 + up * 40, 140 - up * 200], P3 = [92 + up * 84, 210 - up * 300];
    const bz = u => { const a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, c = 3 * u * u * (1 - u), e = u ** 3; return [a * P0[0] + b * P1[0] + c * P2[0] + e * P3[0], a * P0[1] + b * P1[1] + c * P2[1] + e * P3[1]]; };
    const N = 24, left = [], right = []; for (let i = 0; i <= N; i++) { const u = i / N, p = bz(u), q = bz(Math.min(1, u + 0.01)), p0 = bz(Math.max(0, u - 0.01)); const tx = q[0] - p0[0], ty = q[1] - p0[1], l = Math.hypot(tx, ty) || 1; const w = 30 - 18 * u; left.push([p[0] - ty / l * w, p[1] + tx / l * w]); right.push([p[0] + ty / l * w, p[1] - tx / l * w]); }
    ctx.beginPath(); left.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); right.reverse().forEach(p => ctx.lineTo(...p)); ctx.closePath(); ctx.fillStyle = lin(ctx, 60, 0, 160, 0, [[0, L], [0.5, COL], [1, D]]); ctx.fill();
    ctx.strokeStyle = rgba('#2a2830', 0.22); ctx.lineWidth = 2; for (let i = 3; i < N; i += 2) { const a = left[i], b = right[N - i]; ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo((a[0] + b[0]) / 2 + 3, (a[1] + b[1]) / 2 + 4, ...b); ctx.stroke(); }
    if (o.claqueta && A.__clap) { ctx.save(); ctx.translate(P3[0], P3[1] + 16); A.__clap(ctx, t, { size: 0.5 }); ctx.restore(); }
    if (o.rider) { ctx.save(); ctx.translate(-120, -130); A.ball(ctx, t, o.rider, { r: 60, expr: 'happy' }); ctx.restore(); }
    ctx.restore();
    ctx.translate(0, bob); leg(-70, 0, true); leg(112, 1.5, true); ctx.restore(); }

  // ======================================================================= GOLDEN PAGODA / STUPA (origin = base centre, ≈ 300 tall at s = 1)
  function pagoda(ctx, t, o = {}) { const s = o.s ?? 1; ctx.save(); ctx.scale(s, s);
    const gold = (x0, x1) => lin(ctx, x0, 0, x1, 0, [[0, '#8a5a10'], [0.25, '#f6d36a'], [0.45, '#fff4b8'], [0.7, '#d9a12a'], [1, '#6a420a']]);
    shadow(ctx, 0, 2, 130, 12);
    for (let k = 0; k < 3; k++) { const w = 120 - k * 22, y = -k * 22; ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(w, y); ctx.lineTo(w - 6, y - 22); ctx.lineTo(-w + 6, y - 22); ctx.closePath(); ctx.fillStyle = gold(-w, w); ctx.fill(); ctx.fillStyle = 'rgba(80,50,0,.25)'; ctx.fillRect(-w, y - 3, 2 * w, 3); }
    // bell
    ctx.beginPath(); ctx.moveTo(-72, -66); ctx.bezierCurveTo(-74, -130, -40, -168, 0, -176); ctx.bezierCurveTo(40, -168, 74, -130, 72, -66); ctx.closePath(); ctx.fillStyle = gold(-72, 72); ctx.fill();
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(0, -84 - k * 26, 66 - k * 12, 6, 0, 0, Math.PI); ctx.strokeStyle = 'rgba(120,70,0,.35)'; ctx.lineWidth = 3; ctx.stroke(); }
    // banded cone + spire + umbrella
    for (let k = 0; k < 6; k++) { const w = 30 - k * 4, y = -176 - k * 16; ctx.beginPath(); ctx.ellipse(0, y, w, 7, 0, 0, TAU); ctx.fillStyle = gold(-w, w); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-8, -270); ctx.lineTo(0, -330); ctx.lineTo(8, -270); ctx.closePath(); ctx.fillStyle = gold(-8, 8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-22, -296); ctx.quadraticCurveTo(0, -312, 22, -296); ctx.lineTo(0, -306); ctx.closePath(); ctx.fillStyle = '#f2c84a'; ctx.fill();
    // sparkle
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const k = 0.5 + 0.5 * Math.sin(t * 3 + (o.seed ?? 0)); const g = rad(ctx, 0, -332, 0, 40, [[0, `rgba(255,255,220,${0.9 * k})`], [1, 'rgba(255,255,220,0)']]); ctx.fillStyle = g; ctx.fillRect(-40, -372, 80, 80); ctx.fillStyle = `rgba(255,255,240,${0.8 * k})`; ctx.fillRect(-1.5, -360, 3, 56); ctx.fillRect(-28, -333, 56, 3);
    const hl = lin(ctx, -72, 0, 72, 0, [[0, 'rgba(255,255,255,0)'], [0.3 + 0.3 * Math.sin(t * 0.8), 'rgba(255,255,230,.35)'], [1, 'rgba(255,255,255,0)']]); ctx.beginPath(); ctx.moveTo(-72, -66); ctx.bezierCurveTo(-74, -130, -40, -168, 0, -176); ctx.bezierCurveTo(40, -168, 74, -130, 72, -66); ctx.closePath(); ctx.fillStyle = hl; ctx.fill(); ctx.restore();
    ctx.restore(); }

  // ======================================================================= WOODEN WELCOME SIGN with thickness + snow (origin = ground)
  function floridaSign(ctx, t, o = {}) {
    shadow(ctx, 20, 4, 150, 12, 0.35);
    for (const x of [-90, 90]) { rr(ctx, x - 9, -150, 18, 150, 6); ctx.fillStyle = lin(ctx, x - 9, 0, x + 9, 0, [[0, '#a8703a'], [0.5, '#7a4a20'], [1, '#4a2a10']]); ctx.fill(); }
    // board: front face + top + right side (depth)
    const W = 300, H = 128, x0 = -W / 2, y0 = -250, dx = 14, dy = -10;
    ctx.beginPath(); ctx.moveTo(x0 + W, y0); ctx.lineTo(x0 + W + dx, y0 + dy); ctx.lineTo(x0 + W + dx, y0 + H + dy); ctx.lineTo(x0 + W, y0 + H); ctx.closePath(); ctx.fillStyle = '#5a3416'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + dx, y0 + dy); ctx.lineTo(x0 + W + dx, y0 + dy); ctx.lineTo(x0 + W, y0); ctx.closePath(); ctx.fillStyle = '#b07a44'; ctx.fill();
    rr(ctx, x0, y0, W, H, 6); ctx.fillStyle = lin(ctx, 0, y0, 0, y0 + H, [[0, '#cf975c'], [1, '#93602c']]); ctx.fill();
    ctx.strokeStyle = 'rgba(70,35,10,.35)'; ctx.lineWidth = 2; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x0, y0 + k * H / 4); ctx.lineTo(x0 + W, y0 + k * H / 4); ctx.stroke(); } const r = rng(5); for (let i = 0; i < 26; i++) { ctx.beginPath(); const yy = y0 + r() * H; ctx.moveTo(x0 + r() * W, yy); ctx.lineTo(x0 + r() * W, yy + 1); ctx.strokeStyle = 'rgba(90,50,20,.25)'; ctx.stroke(); }
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const carve = (txt, y, sz) => { ctx.font = `${sz}px "Nunito-Black"`; ctx.fillStyle = 'rgba(60,30,8,.7)'; ctx.fillText(txt, 1.5, y + 2); ctx.fillStyle = '#fff4dc'; ctx.fillText(txt, 0, y); };
    carve('WELCOME TO', y0 + 26, 20); carve('HOLLYWOOD', y0 + 66, 44); carve('FLORIDA', y0 + 104, 18); ctx.restore();
    // snow on the top edge and on the posts' caps
    ctx.beginPath(); ctx.moveTo(x0 - 4, y0 + 2); for (let x = 0; x <= W + 20; x += 20) ctx.quadraticCurveTo(x0 + x - 10, y0 - 12 - (x % 40 ? 3 : 0) + dy * x / W, x0 + x, y0 - 4 + dy * x / W); ctx.lineTo(x0 + W + dx, y0 + dy + 4); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, y0 - 14, 0, y0 + 4, [[0, '#ffffff'], [1, '#d8e4f2']]); ctx.fill(); }

  // ======================================================================= HOOK BLOCK with slings (realistic crane rigging). origin = hook throat
  /** o.slings: [[x, y], …] attachment points (relative), o.open (released) */
  function hookRig(ctx, t, o = {}) {
    // cables going up out of frame
    ctx.strokeStyle = '#1c1e24'; ctx.lineWidth = 4; for (const dx of [-14, -5, 5, 14]) { ctx.beginPath(); ctx.moveTo(dx, -120); ctx.lineTo(dx * 0.4, -1800); ctx.stroke(); }
    // block (two cheek plates + sheaves)
    rr(ctx, -48, -150, 96, 84, 12); ctx.fillStyle = lin(ctx, -48, 0, 48, 0, [[0, '#ffe066'], [0.45, '#f2b821'], [1, '#9a6a08']]); ctx.fill();
    ctx.fillStyle = 'rgba(40,30,0,.25)'; ctx.fillRect(-48, -96, 96, 6); for (const dx of [-24, 0, 24]) { circ(ctx, dx, -124, 10); ctx.fillStyle = '#2a2c34'; ctx.fill(); circ(ctx, dx, -124, 4); ctx.fillStyle = '#8a8e98'; ctx.fill(); }
    ctx.fillStyle = '#1a1a1a'; ctx.font = '16px "Nunito-Black"'; ctx.textAlign = 'center'; ctx.fillText('40 T', 0, -76);
    // swivel + hook
    rr(ctx, -10, -66, 20, 26, 5); ctx.fillStyle = '#6a6e78'; ctx.fill();
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(0, -10); ctx.arc(-26, 18, 28, -0.3, Math.PI * 0.95); ctx.lineWidth = 18; ctx.strokeStyle = '#3a3e48'; ctx.stroke(); ctx.lineWidth = 7; ctx.strokeStyle = '#9aa0ac'; ctx.stroke();
    // safety latch
    if (!o.open) { ctx.beginPath(); ctx.moveTo(-52, 12); ctx.lineTo(-4, -6); ctx.lineWidth = 4; ctx.strokeStyle = '#e8323c'; ctx.stroke(); }
    // slings (steel wire ropes) to the load
    if (o.slings) { for (const [x, y] of o.slings) { ctx.beginPath(); ctx.moveTo(-10, 30); ctx.lineTo(x, y); ctx.lineWidth = 5; ctx.strokeStyle = '#2a2a30'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#7a7e88'; ctx.stroke(); circ(ctx, x, y, 7); ctx.fillStyle = '#4a4e58'; ctx.fill(); } }
  }

  // ======================================================================= ICONS the font lacks (♪ ✓ ☕ ☺ ✋ 💬 ♥), drawn as shapes. (x, y) = centre, sz ≈ text size
  function icon(ctx, kind, x, y, sz, col = '#ffd23f', o = {}) {
    const s = sz / 60; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const ink = o.ink ?? 'rgba(28,34,54,.9)', ow = o.ow ?? 5;
    const fillInk = (fill) => { if (ow) { ctx.lineWidth = ow * 2 / s; ctx.strokeStyle = ink; ctx.stroke(); } ctx.fillStyle = fill; ctx.fill(); };
    if (kind === 'note') { ctx.beginPath(); ell(ctx, -10, 16, 13, 10); ctx.moveTo(1, 16); ctx.rect(0, -28, 6, 44); ctx.moveTo(6, -28); ctx.quadraticCurveTo(22, -20, 20, -2); ctx.quadraticCurveTo(16, -14, 6, -16); fillInk(col); }
    else if (kind === 'check') { ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-6, 16); ctx.lineTo(22, -18); ctx.lineWidth = 16; ctx.strokeStyle = ink; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = col; ctx.stroke(); }
    else if (kind === 'cup') { ctx.beginPath(); ctx.moveTo(-24, -12); ctx.lineTo(18, -12); ctx.lineTo(13, 18); ctx.quadraticCurveTo(-3, 24, -19, 18); ctx.closePath(); fillInk(lin(ctx, -24, 0, 18, 0, [[0, '#ffffff'], [1, '#c8ccd8']]));
      ctx.beginPath(); ctx.arc(22, 0, 9, -1.4, 1.4); ctx.lineWidth = 6; ctx.strokeStyle = '#d8dce6'; ctx.stroke(); ell(ctx, -3, -12, 21, 5); ctx.fillStyle = '#8a5a2e'; ctx.fill();
      for (const dx of [-10, 4]) { ctx.beginPath(); ctx.moveTo(dx, -20); ctx.quadraticCurveTo(dx - 6, -28, dx, -36); ctx.quadraticCurveTo(dx + 6, -42, dx, -50); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke(); } }
    else if (kind === 'smile') { circ(ctx, 0, 0, 24); fillInk(rad(ctx, 0, 0, 2, 26, [[0, '#fff2a0'], [0.6, col], [1, shade(col, -0.3)]], -8, -8)); ctx.fillStyle = '#3a2a10'; circ(ctx, -8, -6, 3.5); ctx.fill(); circ(ctx, 8, -6, 3.5); ctx.fill(); ctx.beginPath(); ctx.arc(0, 2, 12, 0.3, Math.PI - 0.3); ctx.lineWidth = 3.5; ctx.strokeStyle = '#3a2a10'; ctx.stroke(); }
    else if (kind === 'heart') { ctx.beginPath(); ctx.moveTo(0, 22); ctx.bezierCurveTo(-34, 0, -22, -30, 0, -12); ctx.bezierCurveTo(22, -30, 34, 0, 0, 22); fillInk(rad(ctx, 0, 0, 2, 30, [[0, '#ff8aa0'], [1, '#d81e4a']], -8, -10)); }
    else if (kind === 'chat') { ctx.beginPath(); rr(ctx, -26, -20, 52, 34, 12); ctx.moveTo(-10, 14); ctx.lineTo(-16, 26); ctx.lineTo(2, 14); fillInk(lin(ctx, 0, -20, 0, 20, [[0, '#6aa8ff'], [1, '#2647c8']])); ctx.fillStyle = '#fff'; for (const dx of [-12, 0, 12]) { circ(ctx, dx, -3, 3.5); ctx.fill(); } }
    else if (kind === 'hand') { ctx.beginPath(); rr(ctx, -16, -6, 32, 30, 10); for (let k = 0; k < 4; k++) rr(ctx, -16 + k * 8.5, -30 + Math.abs(k - 1.5) * 4, 7.5, 30, 4); ctx.save(); ctx.translate(-16, 4); ctx.rotate(-0.7); rr(ctx, -4, -16, 8, 22, 4); ctx.restore(); fillInk('#f2c49a'); }
    ctx.restore();
  }
  // ======================================================================= 3D INSERT PROPS: golden trophy, Everest, twin towers (origin = base centre)
  function trophy(ctx, t, o = {}) {
    const s = o.s ?? 1; ctx.save(); ctx.scale(s, s);
    const GOLD = (x0, x1) => lin(ctx, x0, 0, x1, 0, [[0, '#7a5208'], [0.18, '#c8901c'], [0.38, '#ffe9a0'], [0.5, '#f6c844'], [0.75, '#b87e14'], [1, '#5a3a04']]);
    shadow(ctx, 0, 0, 120, 14, 0.5);
    // marble base (two steps) + plaque
    for (const [y, w, h] of [[-40, 220, 40], [-80, 170, 40]]) { ctx.beginPath(); rr(ctx, -w / 2, y, w, h, 6); ctx.fillStyle = lin(ctx, -w / 2, 0, w / 2, 0, [[0, '#1a1a20'], [0.4, '#3a3a46'], [1, '#0c0c10']]); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-w / 2 + 6, y + 3, w - 12, 4); }
    ctx.beginPath(); rr(ctx, -56, -32, 112, 26, 4); ctx.fillStyle = GOLD(-56, 56); ctx.fill();
    // stem + knot
    ctx.beginPath(); ctx.moveTo(-50, -80); ctx.quadraticCurveTo(-14, -100, -12, -150); ctx.lineTo(12, -150); ctx.quadraticCurveTo(14, -100, 50, -80); ctx.closePath(); ctx.fillStyle = GOLD(-50, 50); ctx.fill();
    ctx.beginPath(); ell(ctx, 0, -152, 26, 12); ctx.fillStyle = GOLD(-26, 26); ctx.fill();
    // handles (behind the cup rim)
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 78, -290); ctx.bezierCurveTo(sx * 150, -300, sx * 150, -200, sx * 60, -195); ctx.lineWidth = 16; ctx.strokeStyle = '#6a4806'; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = sx < 0 ? '#ffe08a' : '#c08a1a'; ctx.stroke(); }
    // cup bowl
    ctx.beginPath(); ctx.moveTo(-92, -310); ctx.bezierCurveTo(-92, -220, -50, -168, 0, -164); ctx.bezierCurveTo(50, -168, 92, -220, 92, -310); ctx.closePath(); ctx.fillStyle = GOLD(-92, 92); ctx.fill();
    ctx.beginPath(); ell(ctx, 0, -310, 92, 18); ctx.fillStyle = lin(ctx, 0, -328, 0, -292, [[0, '#ffe9a0'], [1, '#8a5e0a']]); ctx.fill();
    ctx.beginPath(); ell(ctx, 0, -308, 80, 12); ctx.fillStyle = lin(ctx, 0, -320, 0, -296, [[0, '#4a3004'], [1, '#a87810']]); ctx.fill();
    // moving specular glint
    const g = ((t * 0.35) % 1.6) - 0.3; ctx.save(); ctx.beginPath(); ctx.moveTo(-92, -310); ctx.bezierCurveTo(-92, -220, -50, -168, 0, -164); ctx.bezierCurveTo(50, -168, 92, -220, 92, -310); ctx.closePath(); ctx.clip();
    ctx.fillStyle = lin(ctx, -100 + g * 200, -300, -60 + g * 200, -180, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(-100, -330, 200, 170); ctx.restore();
    // star emblem on the cup
    ctx.save(); ctx.translate(0, -240); ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 11 : 26, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fillStyle = lin(ctx, -26, -26, 26, 26, [[0, '#fff6c8'], [1, '#c08a1a']]); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(90,60,4,.6)'; ctx.stroke(); ctx.restore();
    ctx.restore(); }

  function everest(ctx, t, o = {}) {
    const s = o.s ?? 1; ctx.save(); ctx.scale(s, s);
    // far range (hazy)
    ctx.beginPath(); ctx.moveTo(-330, 0); ctx.lineTo(-250, -120); ctx.lineTo(-190, -80); ctx.lineTo(-120, -150); ctx.lineTo(160, -140); ctx.lineTo(240, -90); ctx.lineTo(330, 0); ctx.closePath(); ctx.fillStyle = 'rgba(180,196,224,.55)'; ctx.fill();
    // main peak: lit west face + shadowed east face, sharp ridge
    const P = [-20, -300];
    ctx.beginPath(); ctx.moveTo(-300, 0); ctx.lineTo(-170, -130); ctx.lineTo(-110, -170); ctx.lineTo(-60, -240); ctx.lineTo(P[0], P[1]); ctx.lineTo(10, -180); ctx.lineTo(-30, -60); ctx.lineTo(-10, 0); ctx.closePath();
    ctx.fillStyle = lin(ctx, -300, -300, 0, 0, [[0, '#8a96a8'], [1, '#4a5466']]); ctx.fill();
    ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(60, -250); ctx.lineTo(110, -200); ctx.lineTo(200, -140); ctx.lineTo(300, 0); ctx.lineTo(-10, 0); ctx.lineTo(-30, -60); ctx.lineTo(10, -180); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, -300, 300, 0, [[0, '#3a4252'], [1, '#232a36']]); ctx.fill();
    // rock strata
    const r = rng(5); ctx.lineWidth = 2; for (let i = 0; i < 26; i++) { const y = -20 - r() * 220, x = -240 + r() * 460, w = 20 + r() * 50; ctx.strokeStyle = x < 0 ? 'rgba(40,48,62,.35)' : 'rgba(10,14,20,.35)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + 8 + r() * 10); ctx.stroke(); }
    // snow: cap + couloirs (lit vs shade)
    ctx.beginPath(); ctx.moveTo(-110, -170); ctx.lineTo(-60, -240); ctx.lineTo(P[0], P[1]); ctx.lineTo(10, -180); ctx.lineTo(-8, -150); ctx.lineTo(-30, -175); ctx.lineTo(-52, -140); ctx.lineTo(-78, -168); ctx.closePath(); ctx.fillStyle = lin(ctx, -110, -300, 0, -140, [[0, '#ffffff'], [1, '#dfe8f6']]); ctx.fill();
    ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(60, -250); ctx.lineTo(110, -200); ctx.lineTo(80, -190); ctx.lineTo(54, -214); ctx.lineTo(30, -170); ctx.lineTo(10, -180); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, -300, 110, -180, [[0, '#b8c6dc'], [1, '#8a9ab4']]); ctx.fill();
    for (const [x0, y0, x1, y1] of [[-170, -130, -150, -60], [-110, -170, -96, -90], [110, -200, 130, -120], [200, -140, 214, -70]]) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - 8, y1); ctx.lineTo(x1 + 6, y1 + 6); ctx.closePath(); ctx.fillStyle = x0 < 0 ? 'rgba(255,255,255,.85)' : 'rgba(170,186,210,.8)'; ctx.fill(); }
    // summit plume (wind-blown snow)
    ctx.save(); ctx.globalAlpha *= 0.55; for (let k = 0; k < 4; k++) { const u = (t * 0.25 + k / 4) % 1; ctx.beginPath(); ell(ctx, P[0] + 30 + u * 140, P[1] + 4 + u * 20, 20 + u * 40, 8 + u * 8); ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - u)})`; ctx.fill(); } ctx.restore();
    // base haze
    ctx.fillStyle = lin(ctx, 0, -60, 0, 0, [[0, 'rgba(220,230,245,0)'], [1, 'rgba(220,230,245,.75)']]); ctx.fillRect(-330, -60, 660, 62);
    ctx.restore(); }

  function twinTowers(ctx, t, o = {}) {
    const s = o.s ?? 1; ctx.save(); ctx.scale(s, s);
    const tower = (cx) => {
      const tiers = [[0, 62], [-160, 56], [-250, 48], [-310, 40], [-350, 32], [-380, 24], [-400, 16]];
      for (let i = 0; i < tiers.length; i++) { const [y0, hw] = tiers[i], y1 = i + 1 < tiers.length ? tiers[i + 1][0] : -420;
        ctx.beginPath(); ctx.rect(cx - hw, y1, hw * 2, y0 - y1);
        ctx.fillStyle = lin(ctx, cx - hw, 0, cx + hw, 0, [[0, '#5a6474'], [0.25, '#dfe6ee'], [0.45, '#a8b4c4'], [0.7, '#6e7a8c'], [1, '#2e3644']]); ctx.fill();
        ctx.fillStyle = 'rgba(30,40,60,.35)'; for (let x = cx - hw + 6; x < cx + hw - 2; x += 9) ctx.fillRect(x, y1 + 2, 2, y0 - y1 - 4);   // mullions
        ctx.fillStyle = 'rgba(255,255,255,.25)'; for (let y = y1 + 10; y < y0; y += 14) ctx.fillRect(cx - hw, y, hw * 2, 1.5);
        ctx.fillStyle = '#c8d2de'; ctx.fillRect(cx - hw - 2, y1 - 3, hw * 2 + 4, 4); }
      // pinnacle + spire
      ctx.beginPath(); ctx.moveTo(cx - 12, -420); ctx.lineTo(cx, -470); ctx.lineTo(cx + 12, -420); ctx.closePath(); ctx.fillStyle = lin(ctx, cx - 12, 0, cx + 12, 0, [[0, '#e8eef6'], [1, '#6a7484']]); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx, -470); ctx.lineTo(cx, -560); ctx.lineWidth = 4; ctx.strokeStyle = '#d8e0ea'; ctx.stroke();
      // sky reflection sweep
      const g = ((t * 0.3 + cx * 0.003) % 1.4) - 0.2; ctx.save(); ctx.beginPath(); ctx.rect(cx - 62, -420, 124, 420); ctx.clip(); ctx.fillStyle = lin(ctx, 0, -420 + g * 500, 0, -300 + g * 500, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.28)'], [1, 'rgba(255,255,255,0)']]); ctx.fillRect(cx - 62, -420, 124, 420); ctx.restore(); };
    shadow(ctx, 0, 0, 200, 14, 0.45);
    tower(-80); tower(80);
    // skybridge (two levels) between the towers
    ctx.beginPath(); rr(ctx, -30, -186, 60, 16, 3); ctx.fillStyle = lin(ctx, 0, -186, 0, -170, [[0, '#e8eef6'], [1, '#6a7484']]); ctx.fill();
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 18, -172); ctx.lineTo(sx * 30, -120); ctx.lineWidth = 4; ctx.strokeStyle = '#8a96a8'; ctx.stroke(); }
    ctx.restore(); }

  // ======================================================================= THE THIEF v2 — glossy 3D "plasticine" rascal; head + hair are ONE silhouette shaped like India
  // origin = feet, ≈ 520 tall at s = 1. Each part: extruded back face (depth), lit front with a soft key light, bevel highlight, dark outline.
  function thief(ctx, t, o = {}, talk = 0) {
    const s = o.s ?? 1; ctx.save(); ctx.scale(s, s);
    const INK = '#0a0a10', D = [7, 9];
    const slab3 = (path, base, o2 = {}) => {   // extruded glossy slab: depth, lit face, bevel, outline
      const [bx, by, bw, bh] = o2.box; const cx = bx + bw * 0.38, cy = by + bh * 0.3, R = Math.max(bw, bh);
      ctx.save(); ctx.translate(D[0], D[1]); path(); ctx.fillStyle = shade(base, -0.55); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
      path(); ctx.fillStyle = rad(ctx, cx, cy, R * 0.04, R * 0.85, [[0, shade(base, o2.hi ?? 0.5)], [0.45, base], [1, shade(base, -0.45)]]); ctx.fill();
      ctx.save(); path(); ctx.clip(); ctx.translate(-4, -5); path(); ctx.lineWidth = 7; ctx.strokeStyle = rgba(shade(base, 0.7), 0.45); ctx.stroke(); ctx.restore();
      path(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); };
    const gloss = (x, y, rx, ry, a = 0.5, rot = -0.5) => { ctx.save(); ctx.beginPath(); ell(ctx, x, y, rx, ry, rot); ctx.fillStyle = rad(ctx, x, y, 0, Math.max(rx, ry), [[0, `rgba(255,255,255,${a})`], [1, 'rgba(255,255,255,0)']]); ctx.fill(); ctx.restore(); };
    const lean = Math.sin(t * 1.4) * 0.025, bob = Math.sin(t * 2.6) * 3;
    shadow(ctx, 0, 2, 150, 18, 0.55);
    // ---- legs + boots
    for (const sx of [-1, 1]) { const x = sx * 70;
      slab3(() => { ctx.beginPath(); rr(ctx, x - 24, -150, 48, 120, 18); }, '#26252e', { box: [x - 24, -150, 48, 120], hi: 0.35 });
      ctx.fillStyle = '#16151c'; ctx.beginPath(); rr(ctx, x - 30, -82, 60, 16, 6); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();   // ankle strap
      ctx.fillStyle = lin(ctx, x + 6, -82, x + 18, -66, [[0, '#d8dae2'], [1, '#6a6c78']]); ctx.beginPath(); rr(ctx, x + 4, -84, 16, 20, 3); ctx.fill();
      ctx.save(); ctx.translate(x, 0); ctx.scale(sx, 1);   // boots: toes turned outward
      slab3(() => { ctx.beginPath(); ctx.moveTo(-34, -2); ctx.bezierCurveTo(-40, -60, 18, -78, 30, -44); ctx.bezierCurveTo(70, -40, 80, -4, 60, 0); ctx.closePath(); }, '#1c1b22', { box: [-40, -78, 120, 78], hi: 0.55 });
      gloss(30, -36, 20, 10, 0.7, -0.2); gloss(-10, -40, 9, 6, 0.35); ctx.restore(); }
    ctx.save(); ctx.translate(0, bob); ctx.rotate(lean);
    // ---- arms behind: shoulder → elbow out → fist on the hip (glossy black cylinders)
    for (const sx of [-1, 1]) { const S_ = [sx * 78, -318], E_ = [sx * 150, -240], H_ = [sx * 92, -176];
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const path_ = () => { ctx.beginPath(); ctx.moveTo(...S_); ctx.lineTo(...E_); ctx.lineTo(...H_); };
      ctx.save(); ctx.translate(D[0], D[1]); path_(); ctx.lineWidth = 50; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
      path_(); ctx.lineWidth = 50; ctx.strokeStyle = INK; ctx.stroke(); path_(); ctx.lineWidth = 40; ctx.strokeStyle = '#2a2932'; ctx.stroke();
      ctx.save(); ctx.translate(-6, -6); path_(); ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.stroke(); ctx.restore();
      slab3(() => { ctx.beginPath(); ell(ctx, H_[0], H_[1], 30, 26); }, '#25242c', { box: [H_[0] - 30, H_[1] - 26, 60, 52] }); gloss(H_[0] - 8, H_[1] - 10, 10, 6, 0.5); }
    // ---- shirt: lilac / black stripes, rounded torso, scalloped hem
    const shirt = () => { ctx.beginPath(); ctx.moveTo(-86, -350); ctx.quadraticCurveTo(0, -372, 86, -350); ctx.quadraticCurveTo(112, -250, 104, -146);
      for (let k = 0; k <= 10; k++) { const x = 104 - k * 20.8; ctx.quadraticCurveTo(x - 10.4, -128 + (k % 2 ? 0 : 4), x - 20.8, -146); } ctx.quadraticCurveTo(-112, -250, -86, -350); ctx.closePath(); };
    ctx.save(); ctx.translate(D[0], D[1]); shirt(); ctx.fillStyle = '#3a2e48'; ctx.fill(); ctx.restore();
    shirt(); ctx.fillStyle = '#b8a6cc'; ctx.fill(); ctx.save(); shirt(); ctx.clip();
    ctx.fillStyle = '#2a2632'; for (let y = -360; y < -120; y += 46) { ctx.beginPath(); ctx.moveTo(-130, y + 23); ctx.quadraticCurveTo(0, y + 33, 130, y + 23); ctx.lineTo(130, y + 46); ctx.quadraticCurveTo(0, y + 56, -130, y + 46); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = lin(ctx, -110, 0, 110, 0, [[0, 'rgba(0,0,0,.55)'], [0.28, 'rgba(255,255,255,.18)'], [0.45, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.6)']]); ctx.fillRect(-130, -380, 260, 260);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ell(ctx, 0, -350, 110, 40); ctx.fill();   // contact shadow under the head
    ctx.restore(); shirt(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    // ---- the head IS the India silhouette (glossy black, extruded); the face is drawn straight on it — no extra face disc
    // the thin southern tip is cut off (flat chin line at CUT) so the head is the thick upper part of India
    const HS = 480, CUT = 0.17, SY = 1.1; ctx.save(); ctx.translate(0.14 * HS, -350 - CUT * HS * SY + 14); ctx.rotate(-0.03 + lean * 2);
    const chin = x => x > 0.12 ? 1 : CUT - 0.07 * Math.min(1, Math.pow((x + 0.15) / 0.26, 2));   // rounded chin under the face only; the eastern arm stays whole   // rounded chin line instead of a straight cut
    const india = () => { ctx.beginPath(); INDIA.forEach(([x, y], i) => { const c = chin(x), yy = (y > c ? c + 0.006 * Math.sin(i * 1.9) : y) * HS * SY; i ? ctx.lineTo(x * HS, yy) : ctx.moveTo(x * HS, yy); }); ctx.closePath(); };
    slab3(india, '#2e2d38', { box: [-0.48 * HS, -0.45 * HS, 0.7 * HS, 0.55 * HS], hi: 0.6 });
    ctx.save(); india(); ctx.clip(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.06)'; for (const k of [0.92, 0.84]) { ctx.beginPath(); INDIA.forEach(([x, y], i) => (i ? ctx.lineTo(x * HS * k - 8, y * HS * k - 10) : ctx.moveTo(x * HS * k - 8, y * HS * k - 10))); ctx.closePath(); ctx.stroke(); }
      gloss(-0.3 * HS, -0.18 * HS, 60, 22, 0.22, -0.4); ctx.restore();
    if (o.lit > 0.01) { ctx.save(); ctx.globalAlpha *= clamp(o.lit); india(); ctx.clip(); K.flagBadge(ctx, 'USA', -0.13 * HS, -0.17 * HS, 0.36 * HS, { lw: 0 }); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-HS, -HS, 2 * HS, 2 * HS); gloss(-0.3 * HS, -0.18 * HS, 60, 22, 0.3, -0.4); ctx.restore(); india(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); }
    const X_ = v => v * HS, blink = ((t + 1.3) % 4.2) < 0.1 ? 0.12 : 1;
    // eyes: glowing whites, amber iris, angry lids
    for (const [cx, sx] of [[-0.27, -1], [-0.04, 1]]) { const ex = X_(cx), ey = X_(-0.11);
      ctx.save(); ctx.beginPath(); ctx.moveTo(ex - sx * 30, ey - 4 * blink); ctx.quadraticCurveTo(ex, ey - 24 * blink, ex + sx * 30, ey - 16 * blink); ctx.quadraticCurveTo(ex + sx * 6, ey + 18 * blink, ex - sx * 30, ey - 4 * blink); ctx.closePath();
      ctx.fillStyle = rad(ctx, ex, ey, 2, 32, [[0, '#ffffff'], [0.55, '#ffe6c8'], [1, '#f08a3a']]); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.clip();
      ctx.beginPath(); circ(ctx, ex - sx * 2, ey - 2, 11); ctx.fillStyle = rad(ctx, ex - sx * 2, ey - 2, 1, 12, [[0, '#ffd23f'], [1, '#b8680a']]); ctx.fill(); ctx.beginPath(); circ(ctx, ex - sx * 2, ey - 2, 5); ctx.fillStyle = '#0a0604'; ctx.fill(); ctx.beginPath(); circ(ctx, ex - sx * 2 - 3, ey - 6, 2.4); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(ex - sx * 36, ey - 4); ctx.quadraticCurveTo(ex - sx * 4, ey - 24, ex + sx * 34, ey - 40); ctx.lineWidth = 14; ctx.strokeStyle = '#08080c'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex - sx * 30, ey - 8); ctx.quadraticCurveTo(ex - sx * 4, ey - 26, ex + sx * 28, ey - 38); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.stroke(); }   // brow highlight
    if (o.glasses) { const gy = X_(-0.115);   // sporty sunglasses over the eyes (the only addition to the video-6 thief)
      ctx.beginPath(); ctx.moveTo(X_(-0.40), gy - 6); ctx.lineTo(X_(0.09), gy - 14); ctx.lineWidth = 12; ctx.strokeStyle = '#0a0a10'; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = '#e8323c'; ctx.stroke();
      for (const cx of [-0.27, -0.04]) { const ex = X_(cx); ctx.save(); ctx.translate(ex, gy); ctx.rotate(-0.03);
        ctx.beginPath(); rr(ctx, -46, -26, 92, 52, 22); ctx.fillStyle = '#121218'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
        ctx.beginPath(); rr(ctx, -39, -19, 78, 38, 17); ctx.fillStyle = lin(ctx, -39, -19, 39, 19, [[0, '#ffd27a'], [0.35, '#ff7a3a'], [0.7, '#8a3aff'], [1, '#2a4aff']]); ctx.fill();
        ctx.beginPath(); ell(ctx, -14, -8, 16, 6, -0.3); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill(); ctx.restore(); } }
    // nose
    const NY = X_(-0.045); slab3(() => { ctx.beginPath(); ell(ctx, X_(-0.155), NY, 15, 11); }, '#7a4a32', { box: [X_(-0.155) - 15, NY - 11, 30, 22], hi: 0.6 }); gloss(X_(-0.155) - 5, NY - 4, 6, 4, 0.8, 0);
    // big grin with teeth
    const open = 4 + clamp(talk) * 16, mx = X_(-0.145), my = X_(0.0), MW = 74;
    const mouth = () => { ctx.beginPath(); ctx.moveTo(mx - MW, my); ctx.quadraticCurveTo(mx, my + 12 + open * 0.3, mx + MW, my - 4); ctx.quadraticCurveTo(mx + MW * 0.7, my + 34 + open, mx, my + 38 + open); ctx.quadraticCurveTo(mx - MW * 0.7, my + 34 + open, mx - MW, my); ctx.closePath(); };
    mouth(); ctx.fillStyle = '#2a0810'; ctx.fill(); ctx.save(); mouth(); ctx.clip();
    ctx.fillStyle = lin(ctx, 0, my, 0, my + 50, [[0, '#ffffff'], [1, '#d8d4cc']]); ctx.fillRect(mx - MW - 4, my - 10, 2 * MW + 8, 24 + open * 0.2); ctx.fillRect(mx - MW - 4, my + 20 + open * 0.75, 2 * MW + 8, 40);
    ctx.strokeStyle = 'rgba(40,30,30,.7)'; ctx.lineWidth = 2; for (let x = -MW + 10; x < MW; x += 14) { ctx.beginPath(); ctx.moveTo(mx + x, my - 10); ctx.lineTo(mx + x, my + 14 + open * 0.2); ctx.moveTo(mx + x + 7, my + 20 + open * 0.75); ctx.lineTo(mx + x + 7, my + 60); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(mx - MW, my + 16 + open * 0.2); ctx.lineTo(mx + MW, my + 16 + open * 0.2); ctx.stroke(); ctx.restore();
    mouth(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
    if (o.scarf) { // knitted wool scarf: a thick wrap under the chin + one tail hanging over the chest, ribbed knit, soft shading, fringe
      const sway = Math.sin(t * 2.1) * 4;
      const knit = (path, x0, y0, x1, y1, base) => { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 8; path(); ctx.fillStyle = base; ctx.fill(); ctx.restore();
        ctx.save(); path(); ctx.clip(); ctx.fillStyle = lin(ctx, x0, y0, x0, y1, [[0, shade(base, 0.25)], [0.5, base], [1, shade(base, -0.45)]]); ctx.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
          ctx.lineWidth = 2; for (let x = x0; x < x1; x += 9) for (let y = y0; y < y1; y += 10) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4.5, y + 6); ctx.lineTo(x + 9, y); ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 1, y - 1.5); ctx.lineTo(x + 4.5, y + 3.5); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.stroke(); }
          for (let y = y0 + 14; y < y1; y += 28) { ctx.fillStyle = 'rgba(240,236,226,.85)'; ctx.fillRect(x0 - 10, y, x1 - x0 + 20, 7); }
          ctx.fillStyle = lin(ctx, x0, 0, x1, 0, [[0, 'rgba(0,0,0,.35)'], [0.35, 'rgba(255,255,255,.06)'], [1, 'rgba(0,0,0,.4)']]); ctx.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20); ctx.restore();
        path(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,6,8,.7)'; ctx.stroke(); };
      const tail = () => { ctx.beginPath(); ctx.moveTo(-70, -340); ctx.quadraticCurveTo(-86 + sway * 0.3, -280, -80 + sway, -206); ctx.lineTo(-34 + sway, -200); ctx.quadraticCurveTo(-36 + sway * 0.3, -280, -24, -336); ctx.closePath(); };
      knit(tail, -90, -345, -20, -195, '#b8242c');
      ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let k = 0; k < 7; k++) { const fx = -78 + sway + k * 7; ctx.beginPath(); ctx.moveTo(fx, -203); ctx.lineTo(fx + Math.sin(t * 3 + k) * 2, -182); ctx.stroke(); }
      const wrap = () => { ctx.beginPath(); ctx.moveTo(-104, -356); ctx.bezierCurveTo(-40, -372, 50, -372, 108, -352); ctx.bezierCurveTo(116, -330, 110, -314, 100, -306); ctx.bezierCurveTo(40, -320, -40, -320, -100, -304); ctx.bezierCurveTo(-112, -318, -112, -340, -104, -356); ctx.closePath(); };
      knit(wrap, -112, -372, 116, -304, '#c42a32');
      ctx.beginPath(); ell(ctx, -52, -330, 26, 20); ctx.fillStyle = rad(ctx, -58, -336, 2, 28, [[0, '#e0444a'], [1, '#7a1218']]); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,6,8,.7)'; ctx.stroke(); }
    ctx.restore(); ctx.restore(); }

  // ======================================================================= LIKE / SUBSCRIBE / BELL reminder (compact, for a free corner); u = seconds since it appeared
  function subNudge(ctx, t, u) {
    const pop = k => { const v = clamp(k); return v >= 1 ? 1 : 1 + 2.7 * Math.pow(v - 1, 3) + 1.7 * Math.pow(v - 1, 2); };
    const tLike = 0.9, tSub = 1.8, tBell = 2.7;
    const btn = (x, k, draw) => { const sc = pop(k); if (sc <= 0) return; ctx.save(); ctx.translate(x, 0); ctx.scale(sc, sc); draw(); ctx.restore(); };
    const press = tc => { const d = u - tc; return d > 0 && d < 0.18 ? Math.sin(Math.PI * d / 0.18) : 0; };
    // LIKE: glossy blue disc with a thumb
    btn(-140, u / 0.3, () => { const p = press(tLike), liked = u > tLike; ctx.save(); ctx.scale(1 + 0.05 * p, 1 - 0.07 * p);
      ctx.beginPath(); circ(ctx, 0, 6, 52); ctx.fillStyle = '#123a90'; ctx.fill(); ctx.beginPath(); circ(ctx, 0, 0, 52); ctx.fillStyle = rad(ctx, 0, 0, 4, 56, [[0, liked ? '#5aa0ff' : '#6aa8ff'], [0.7, liked ? '#1f6ff0' : '#2f7cf6'], [1, '#174fb8']], -16, -20); ctx.fill();
      ctx.beginPath(); ell(ctx, -10, -24, 28, 12, -0.3); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); rr(ctx, -24, -4, 12, 28, 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, 24); ctx.lineTo(-8, -2); ctx.lineTo(4, -24); ctx.quadraticCurveTo(14, -26, 12, -12); ctx.lineTo(10, -4); ctx.lineTo(24, -4); ctx.quadraticCurveTo(32, -2, 28, 8); ctx.lineTo(22, 24); ctx.closePath(); ctx.fill(); ctx.restore();
      const h = u - tLike; if (h > 0 && h < 1.2) for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.45, d = 50 + h * 110; ctx.save(); ctx.globalAlpha *= clamp(1.2 - h); icon(ctx, 'heart', Math.cos(a) * d, Math.sin(a) * d - h * 30, 26 * (1 - h / 1.6), '#ff4d6d', { ow: 0 }); ctx.restore(); } });
    // SUBSCRIBE: red pill that turns grey "SUSCRITO" when clicked
    btn(40, (u - 0.12) / 0.3, () => { const p = press(tSub), done = u > tSub; ctx.save(); ctx.scale(1 + 0.04 * p, 1 - 0.06 * p);
      ctx.beginPath(); rr(ctx, -95, -30, 190, 66, 33); ctx.fillStyle = done ? '#55575f' : '#9a0c18'; ctx.fill();
      ctx.beginPath(); rr(ctx, -95, -36, 190, 66, 33); ctx.fillStyle = done ? lin(ctx, 0, -36, 0, 30, [[0, '#9a9ca6'], [1, '#6e7078']]) : lin(ctx, 0, -36, 0, 30, [[0, '#ff4a4a'], [1, '#d01622']]); ctx.fill();
      ctx.beginPath(); rr(ctx, -80, -32, 160, 18, 9); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = `${done ? 26 : 25}px "Nunito-Black"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(done ? 'SUSCRITO' : 'SUSCRÍBETE', done ? 12 : 0, -2);
      if (done) icon(ctx, 'check', -62, -2, 26, '#ffffff', { ow: 0 }); ctx.restore(); });
    // BELL: golden bell that swings and rings when clicked
    btn(178, (u - 0.24) / 0.3, () => { const b = u - tBell, sw = b > 0 ? Math.exp(-2.5 * b) * Math.sin(b * 16) * 0.45 : 0; ctx.save(); ctx.rotate(sw);
      ctx.beginPath(); circ(ctx, 0, -38, 6); ctx.fillStyle = '#c8901c'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-30, 22); ctx.quadraticCurveTo(-30, -34, 0, -34); ctx.quadraticCurveTo(30, -34, 30, 22); ctx.lineTo(38, 30); ctx.lineTo(-38, 30); ctx.closePath(); ctx.fillStyle = lin(ctx, -38, 0, 38, 0, [[0, '#a87010'], [0.3, '#ffe9a0'], [0.6, '#f2b821'], [1, '#8a5a04']]); ctx.fill();
      ctx.beginPath(); circ(ctx, 0, 34, 8); ctx.fillStyle = '#8a5a04'; ctx.fill();
      if (b > 0 && b < 1.0) { ctx.strokeStyle = `rgba(255,220,120,${1 - b})`; ctx.lineWidth = 4; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(0, 0, 50 + b * 20, sx > 0 ? -0.6 : Math.PI - 0.6 + 1.2 - 1.2, sx > 0 ? 0.6 : Math.PI + 0.6); ctx.stroke(); } } ctx.restore(); });
    // hand cursor: like → subscribe → bell
    const path = [[260, 140, 0.35], [-140, 10, tLike], [40, 10, tSub], [178, 10, tBell], [300, 150, tBell + 0.8]];
    let P = null; for (let k = 0; k + 1 < path.length; k++) { const [x0, y0, t0] = path[k], [x1, y1, t1] = path[k + 1]; if (u >= t0 && u <= t1) { const e = clamp((u - t0) / (t1 - t0)), ee = e * e * (3 - 2 * e); P = [x0 + (x1 - x0) * ee, y0 + (y1 - y0) * ee]; } }
    if (P && u < tBell + 0.8) { const pr = Math.max(press(tLike), press(tSub), press(tBell)); ctx.save(); ctx.translate(P[0] + 6, P[1] + 14); ctx.scale(1 - 0.12 * pr, 1 - 0.12 * pr); icon(ctx, 'hand', 0, 0, 58, '#ffffff', { ow: 4 }); ctx.restore(); }
  }

  return { person, coyote, elephant, pagoda, floridaSign, hookRig, icon, trophy, everest, twinTowers, thief, subNudge };
}
