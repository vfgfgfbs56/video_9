// mprops.mjs — props of "¿Quién robó los mamuts?": thaw timer HUD, the three clues (note, broken thermometer, hair bag),
// giant saws + sleds (the hook), the thief's voice message, the Alaska receipt, the AIFA logo, the fossil vitrine,
// the Tultepec trap, microscope + woolly mouse, cargo plane, satellite picture, paleontologist, talking elephant,
// title + stamps, "¿HIELO O FUEGO?" board, TV panel. Volume look: soft key light upper-left, gradients, soft shadows.
import { C } from './lib.mjs';
import { createCanvas } from '../engine/node_modules/@napi-rs/canvas/index.js';

export function makeProps(K, A, A2, M) {
  const { rr, circ, ell, rgba, mix, shade, rng, TAU, clamp, ease } = K; const E = A.E, soft = A.soft;
  const { lin, rad, talkOf, speakingOf, nameTag } = M;
  const text = (ctx, s, x, y, o) => K.text(ctx, s, x, y, o);
  const slab = (ctx, f, col, o) => K.slab(ctx, f, col, o);

  // ---------------------------------------------------------------- TV / phone panel with a live picture
  const Panel = (o = {}) => E({ hud: true, z: o.z ?? 70, x: o.x ?? 1380, y: o.y ?? 470, h: (o.h ?? 420) + 40, in: o.in ?? 'popCard', keepOut: true, ...o, draw: undefined }, (ctx, t, me, st, S) => {
    const w = o.w ?? 600, h = o.h ?? 420;
    soft(ctx, () => { rr(ctx, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 26); ctx.fillStyle = '#1a1c26'; ctx.fill(); }, 30, 14, 0.45);
    slab(ctx, () => rr(ctx, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 26), o.frame ?? '#20232e', { depth: 10, side: '#0a0c12', box: [-w / 2 - 14, -h / 2 - 14, w + 28, h + 28] });
    ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 16); ctx.clip(); o.draw(ctx, t, S, w, h); ctx.restore();
    if (o.label !== false) { const lb = o.label ?? 'EN DIRECTO'; const lw = K.measure(ctx, lb, 26) + 64; slab(ctx, () => rr(ctx, -w / 2 + 16, -h / 2 + 14, lw, 44, 22), o.labelColor ?? C.red, { depth: 4, box: [-w / 2 + 16, -h / 2 + 14, lw, 44] });
      if ((t % 1) < 0.6) { circ(ctx, -w / 2 + 40, -h / 2 + 36, 8); ctx.fillStyle = '#fff'; ctx.fill(); } text(ctx, lb, -w / 2 + 16 + lw / 2 + 12, -h / 2 + 37, { size: 26, color: '#ffffff', ow: 0, shadow: 0 }); }
  });

  // ---------------------------------------------------------------- THAW TIMER (HUD, top-right): hours until the mammoths thaw
  /** o.vals: [{ t, v }] hours; v = 0 → '¡CONGELADOS Y A SALVO!' (green). Pulses red ≤ 10. */
  function ThawClock(o = {}) {
    return E({ hud: true, z: 89, x: o.x ?? 1668, y: o.y ?? 122, h: 150, in: o.in ?? 'none', sfx: { in: false }, keepOut: true, ...o, onBake: (me, S, T) => { me._v = (o.vals || []).map(a => ({ ...a, t: T(a.t) })); } }, (ctx, t, me) => {
      let v = o.v ?? 48, tc = -9; for (const a of me._v || []) if (t >= a.t) { v = a.v; tc = a.t; }
      const safe = v <= 0, urgent = !safe && v <= 10, pulse = urgent ? 1 + 0.035 * Math.sin(t * 8) : 1, w = 360, h = 132, fl = clamp((t - tc) / 0.35);
      ctx.save(); ctx.scale(pulse, pulse);
      const head = safe ? C.green : urgent ? C.red : '#2a7ad8';
      slab(ctx, () => rr(ctx, -w / 2, -h / 2, w, h, 22), safe ? '#effff4' : urgent ? '#fff1f1' : '#ffffff', { depth: 8, side: shade(head, -0.3), box: [-w / 2, -h / 2, w, h] });
      rr(ctx, -w / 2, -h / 2, w, 44, 22); ctx.save(); ctx.clip(); ctx.fillStyle = head; ctx.fillRect(-w / 2, -h / 2, w, 44); ctx.restore();
      text(ctx, safe ? 'LOS MAMUTS' : 'SE DESCONGELAN EN', 22, -h / 2 + 23, { size: 23, color: '#ffffff', ow: 0, shadow: 0 });
      // little thermometer (liquid rises as the hours drop)
      ctx.save(); ctx.translate(-w / 2 + 34, 18); const lv = safe ? 0.1 : 1 - clamp(v / 48) * 0.8; rr(ctx, -9, -46, 18, 62, 9); ctx.fillStyle = '#eef4fb'; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.stroke();
      circ(ctx, 0, 22, 15); ctx.fillStyle = safe ? '#3aa0ff' : C.red; ctx.fill(); ctx.stroke(); ctx.fillStyle = safe ? '#3aa0ff' : C.red; ctx.fillRect(-4, 14 - 52 * lv, 8, 52 * lv); ctx.restore();
      const label = safe ? '¡A SALVO!' : `${v} HORAS`; ctx.save(); ctx.translate(22, 26); ctx.scale(1, fl < 1 ? Math.abs(Math.cos(fl * Math.PI)) : 1);
      K.fitText(ctx, label, 0, 0, w - 90, { size: 56, color: safe ? C.green : urgent ? C.red : C.navy, ow: 0, shadow: 0 }); ctx.restore();
      ctx.restore(); });
  }

  // ---------------------------------------------------------------- the three clues
  /** folded note "VOLVERÁN A CAMINAR" */
  const Note = (o = {}) => A.Note({ lines: ['Volverán', 'a caminar.'], size: 52, w: 440, h: 230, ...o });
  /** broken pocket thermometer; o.f 0..1 reveals the "°F" under the smudge */
  function thermo(ctx, t, o = {}) { const f = clamp(o.f ?? 0); ctx.save(); ctx.rotate(o.rot ?? -0.12);
    soft(ctx, () => { rr(ctx, -70, -230, 140, 440, 50); ctx.fillStyle = '#334'; ctx.fill(); }, 22, 10, 0.4);
    rr(ctx, -70, -230, 140, 440, 50); ctx.fillStyle = lin(ctx, -70, 0, 70, 0, [[0, '#c8ccd6'], [0.3, '#f4f6fa'], [0.7, '#dfe3ea'], [1, '#9aa0ae']]); ctx.fill(); ctx.strokeStyle = 'rgba(30,34,54,.6)'; ctx.lineWidth = 3; ctx.stroke();
    // scale
    ctx.fillStyle = '#2a2f44'; for (let i = 0; i <= 12; i++) { const y = -180 + i * 26; ctx.fillRect(i % 2 ? 4 : -6, y, i % 2 ? 18 : 28, 3); }
    for (const [v, i] of [[40, 0], [20, 4], [0, 8], [-20, 12]]) text(ctx, String(v), -32, -178 + i * 26, { size: 22, color: '#2a2f44', ow: 0, shadow: 0 });
    // glass tube + liquid at -10
    rr(ctx, -12, -200, 24, 330, 12); ctx.fillStyle = 'rgba(230,245,255,.9)'; ctx.fill(); ctx.strokeStyle = 'rgba(60,80,110,.6)'; ctx.lineWidth = 2; ctx.stroke();
    const top = -180 + 10 * 26; ctx.fillStyle = lin(ctx, -6, 0, 6, 0, [[0, '#ff6a6a'], [1, '#b01020']]); ctx.fillRect(-6, top, 12, 130 - top); circ(ctx, 0, 150, 28); ctx.fill(); circ(ctx, -8, 142, 8); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
    // needle arrow at -10
    ctx.beginPath(); ctx.moveTo(30, top + 1); ctx.lineTo(56, top - 10); ctx.lineTo(56, top + 12); ctx.closePath(); ctx.fillStyle = C.red; ctx.fill(); text(ctx, '-10', 0, -232 + 0, { size: 1, color: 'rgba(0,0,0,0)', ow: 0, shadow: 0 });
    // crack across the glass
    ctx.beginPath(); ctx.moveTo(-70, -60); ctx.lineTo(-30, -40); ctx.lineTo(-8, -64); ctx.lineTo(24, -30); ctx.lineTo(70, -48); ctx.strokeStyle = 'rgba(40,50,70,.75)'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8, -64); ctx.lineTo(-14, -96); ctx.moveTo(24, -30); ctx.lineTo(34, -6); ctx.lineWidth = 1.6; ctx.stroke();
    // unit label: smudged, then "°F"
    rr(ctx, -46, 180, 92, 40, 12); ctx.fillStyle = '#fffbe8'; ctx.fill(); ctx.strokeStyle = 'rgba(30,34,54,.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); rr(ctx, -46, 180, 92, 40, 12); ctx.clip(); text(ctx, '°F', 0, 201, { size: 34, color: C.red, ow: 0, shadow: 0 });
    ctx.globalAlpha *= 1 - f; const r = rng(4); for (let i = 0; i < 26; i++) { circ(ctx, -40 + r() * 80, 184 + r() * 32, 4 + r() * 9); ctx.fillStyle = r() < 0.5 ? '#6a5a48' : '#4a3e30'; ctx.fill(); } ctx.restore();
    ctx.restore(); }
  const Thermo = (o = {}) => E({ in: o.in ?? 'popCard', h: 480 * (o.s ?? 1), ...o, onBake: (me, S, T) => { me._f = o.fAt !== undefined ? T(o.fAt) : 1e9; } , s: 1}, (ctx, t, me) => { ctx.scale(o.s ?? 1, o.s ?? 1); thermo(ctx, t, { ...o, f: clamp((t - me._f) / 0.5) }); });
  /** cream curly hairs */
  function hairs(ctx, t, o = {}) { const r = rng(o.seed ?? 7), n = o.n ?? 26, sc = o.scale ?? 1; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) { let x = (r() - 0.5) * 140 * sc, y = (r() - 0.5) * 90 * sc; const a0 = r() * TAU; ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 1; k <= 16; k++) { const a = a0 + k * 0.9 + Math.sin(k * 0.7 + i) * 0.4; x += Math.cos(a) * 7 * sc; y += Math.sin(a) * 7 * sc + Math.sin(k) * 2 * sc; ctx.lineTo(x, y); }
      ctx.strokeStyle = i % 3 ? '#f2e2c0' : '#d8c094'; ctx.lineWidth = (o.w ?? 2.2) * sc; ctx.stroke(); } }
  const HairBag = (o = {}) => A.Bag({ label: 'C', w: 240, h: 280, content: (ctx, t) => hairs(ctx, t, { seed: 3 }), ...o });

  // ---------------------------------------------------------------- the hook: giant circular saws that really cut into the ice
  // blade = brushed steel disk with carbide teeth, expansion slots, hub flange; the highlight stays fixed while the disk spins (anisotropic sheen)
  function bladeDisk(ctx, R, spin, alpha = 1) { const N = 40; ctx.save(); ctx.globalAlpha *= alpha; ctx.rotate(spin);
    ctx.beginPath(); for (let i = 0; i < N; i++) { const a0 = i / N * TAU, a1 = (i + 0.55) / N * TAU, a2 = (i + 0.8) / N * TAU; ctx.lineTo(Math.cos(a0) * R, Math.sin(a0) * R); ctx.lineTo(Math.cos(a1) * (R + 17), Math.sin(a1) * (R + 17)); ctx.lineTo(Math.cos(a2) * (R + 12), Math.sin(a2) * (R + 12)); } ctx.closePath();
    ctx.fillStyle = rad(ctx, -R * 0.2, -R * 0.25, 4, R * 1.15, [[0, '#eef1f5'], [0.45, '#c3c9d2'], [0.8, '#949ca8'], [1, '#626976']]); ctx.fill();
    // carbide tips
    for (let i = 0; i < N; i++) { const a1 = (i + 0.55) / N * TAU, a0 = (i + 0.3) / N * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a0) * (R + 6), Math.sin(a0) * (R + 6)); ctx.lineTo(Math.cos(a1) * (R + 17), Math.sin(a1) * (R + 17)); ctx.lineTo(Math.cos(a1 + 0.03) * (R + 8), Math.sin(a1 + 0.03) * (R + 8)); ctx.closePath(); ctx.fillStyle = i % 2 ? '#b8a670' : '#8e8058'; ctx.fill(); }
    // brushed rings
    const r = rng(11); ctx.lineWidth = 1.2; for (let k = 0; k < 44; k++) { const rr_ = R * (0.3 + r() * 0.66), a = r() * TAU; ctx.beginPath(); ctx.arc(0, 0, rr_, a, a + 0.6 + r() * 2.4); ctx.strokeStyle = r() < 0.5 ? `rgba(255,255,255,${0.06 + r() * 0.12})` : `rgba(20,26,36,${0.05 + r() * 0.1})`; ctx.stroke(); }
    // laser-cut expansion slots ending in a round hole
    for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.3; ctx.beginPath(); ctx.arc(0, 0, R * 0.86, a, a + 0.12); ctx.strokeStyle = 'rgba(16,20,28,.85)'; ctx.lineWidth = 3; ctx.stroke(); circ(ctx, Math.cos(a + 0.12) * R * 0.86, Math.sin(a + 0.12) * R * 0.86, 4.5); ctx.fillStyle = 'rgba(16,20,28,.85)'; ctx.fill(); }
    // printed band (maker ring)
    ctx.beginPath(); ctx.arc(0, 0, R * 0.56, 0, TAU); ctx.strokeStyle = 'rgba(30,40,60,.22)'; ctx.lineWidth = R * 0.09; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.56, 0.4, 1.5); ctx.strokeStyle = 'rgba(210,60,40,.45)'; ctx.lineWidth = R * 0.05; ctx.stroke();
    ctx.restore();
    // fixed anisotropic sheen (two opposite wedges) + dark wedges: what makes a spinning steel disk read as metal
    ctx.save(); ctx.globalAlpha *= alpha; circ(ctx, 0, 0, R + 2); ctx.clip();
    for (const [a, c] of [[-2.2, 'rgba(255,255,255,.42)'], [0.94, 'rgba(255,255,255,.3)'], [-0.6, 'rgba(10,16,28,.25)'], [2.5, 'rgba(10,16,28,.2)']]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R + 4, a - 0.2, a + 0.2); ctx.closePath(); ctx.fillStyle = rad(ctx, 0, 0, R * 0.25, R, [[0, 'rgba(0,0,0,0)'], [0.5, c], [1, 'rgba(0,0,0,0)']]); ctx.fill(); }
    ctx.restore();
    // hub flange + bolts (rotate with the disk)
    ctx.save(); ctx.globalAlpha *= alpha; circ(ctx, 0, 0, R * 0.3); ctx.fillStyle = rad(ctx, -R * 0.08, -R * 0.1, 2, R * 0.32, [[0, '#d0d5dc'], [0.7, '#6c7480'], [1, '#3a404a']]); ctx.fill();
    ctx.rotate(spin); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; circ(ctx, Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2, R * 0.032); ctx.fillStyle = '#2a2e36'; ctx.fill(); circ(ctx, Math.cos(a) * R * 0.2 - 1, Math.sin(a) * R * 0.2 - 1, R * 0.014); ctx.fillStyle = '#b8bec8'; ctx.fill(); }
    circ(ctx, 0, 0, R * 0.09); ctx.fillStyle = rad(ctx, -3, -3, 1, R * 0.1, [[0, '#f0c050'], [1, '#7a5010']]); ctx.fill(); ctx.restore(); }
  /** o.cutY (local y of the ice top along the blade plane): the part of the blade below it is INSIDE the ice (seen through it, tinted),
   *  a kerf opens on the ice, slush + ice dust spray out where the teeth leave the cut; without cutY the blade spins in the air */
  function saw(ctx, t, o = {}) { const R = o.r ?? 150, dir = o.spin ?? 1, spin = dir * t * 22, cy = o.cy ?? 0;
    ctx.save();
    // hydraulic arm: dark outer cylinder + chrome rod
    ctx.fillStyle = lin(ctx, -30, 0, 30, 0, [[0, '#1e2228'], [0.35, '#4a515c'], [0.55, '#5c6470'], [1, '#16191e']]); ctx.fillRect(-30, -R - 1100, 60, 900);
    ctx.fillStyle = lin(ctx, -15, 0, 15, 0, [[0, '#6a727e'], [0.3, '#f4f7fa'], [0.45, '#c9cfd8'], [0.75, '#7c8490'], [1, '#3e444e']]); ctx.fillRect(-15, -R - 210, 30, R * 0.75 + 210 - R * 0.3);
    ctx.fillStyle = lin(ctx, 0, -R - 222, 0, -R - 196, [[0, '#2a2e36'], [1, '#121418']]); rr(ctx, -36, -R - 222, 72, 26, 6); ctx.fill();
    // gearbox behind the hub (a box with depth)
    ctx.fillStyle = '#2c2f36'; ctx.beginPath(); ctx.moveTo(-R * 0.36, -R * 0.62); ctx.lineTo(-R * 0.26, -R * 0.74); ctx.lineTo(R * 0.46, -R * 0.74); ctx.lineTo(R * 0.46, -R * 0.08); ctx.lineTo(R * 0.36, 0.02 * R); ctx.closePath(); ctx.fill();
    rr(ctx, -R * 0.36, -R * 0.62, R * 0.72, R * 0.64, 10); ctx.fillStyle = lin(ctx, 0, -R * 0.62, 0, 0, [[0, '#5a5f68'], [1, '#30333a']]); ctx.fill();
    // blade: in the air, or half buried in the ice
    const cut = o.cutY !== undefined && cy + R > o.cutY; const blur = [0, -0.035, 0.035];
    ctx.save(); if (cut) { ctx.beginPath(); ctx.rect(-R - 40, -R - 60, 2 * R + 80, o.cutY - cy + R + 60); ctx.translate(0, 0); ctx.clip(); }
    ctx.translate(0, cy); blur.forEach((b, i) => bladeDisk(ctx, R, spin + b * dir, i ? 0.32 : 1)); circ(ctx, 0, 0, R + 9); ctx.strokeStyle = 'rgba(225,232,242,.22)'; ctx.lineWidth = 12; ctx.stroke(); ctx.restore();
    if (cut) { // inside the ice: dim, blue, refracted (slightly offset), blurred
      ctx.save(); ctx.beginPath(); ctx.rect(-R - 40, o.cutY, 2 * R + 80, R * 2 + 40); ctx.clip(); ctx.translate(3, cy + 2); ctx.filter = 'blur(1.5px)'; bladeDisk(ctx, R, spin, 0.62); ctx.filter = 'none';
      circ(ctx, 0, 0, R + 16); ctx.fillStyle = 'rgba(70,160,220,.26)'; ctx.fill(); ctx.restore();
      // kerf: the slot opened in the top of the block, with slush on its lips
      const dy_ = o.cutY - cy, c = Math.sqrt(Math.max(0, (R + 14) ** 2 - dy_ * dy_)); ctx.save(); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-c, o.cutY); ctx.lineTo(c, o.cutY); ctx.strokeStyle = 'rgba(10,40,80,.55)'; ctx.lineWidth = 7; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-c, o.cutY - 4); ctx.lineTo(c, o.cutY - 4); ctx.strokeStyle = 'rgba(235,250,255,.85)'; ctx.lineWidth = 2; ctx.stroke();
      const rs = rng(o.seed ?? 4); ctx.filter = 'blur(2px)'; for (let i = 0; i < 18; i++) { const x = -c + rs() * 2 * c; ctx.beginPath(); ctx.ellipse(x, o.cutY - 6, 8 + rs() * 16, 4 + rs() * 4, 0, 0, TAU); ctx.fillStyle = `rgba(245,252,255,${0.5 + rs() * 0.4})`; ctx.fill(); } ctx.filter = 'none';
      // spray + ice mist where the teeth come OUT of the cut (direction of the spin)
      const ex = -dir * c; ctx.save(); ctx.translate(ex, o.cutY - 4); chips(ctx, t, { seed: o.seed, n: 90, dir: dir > 0 ? -2.35 : -0.8 });
      ctx.filter = 'blur(18px)'; for (let k = 0; k < 4; k++) { const ph = (t * 2.2 + k * 0.25) % 1; circ(ctx, -dir * ph * 120, -ph * 140, 30 + ph * 50); ctx.fillStyle = `rgba(235,246,255,${0.35 * (1 - ph)})`; ctx.fill(); } ctx.filter = 'none'; ctx.restore();
      ctx.restore(); }
    // guard over the top half: thick painted steel with depth, hazard stripes, bolts
    ctx.translate(0, cy);
    const gp = (ox, oy) => { ctx.beginPath(); ctx.arc(ox, oy, R + 30, Math.PI * 1.04, Math.PI * 1.96); ctx.lineTo(ox + R * 0.25, oy - R * 0.1); ctx.lineTo(ox - R * 0.25, oy - R * 0.1); ctx.closePath(); };
    gp(14, -10); ctx.fillStyle = '#8a5a00'; ctx.fill();
    gp(0, 0); ctx.fillStyle = lin(ctx, 0, -R - 30, 0, 0, [[0, '#ffc838'], [0.5, '#e8a210'], [1, '#a86a00']]); ctx.fill();
    ctx.save(); gp(0, 0); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(-R - 40, -R - 34, 2 * R + 80, 8);
      ctx.translate(-R * 0.55, -R * 0.85); for (let k = 0; k < 4; k++) { ctx.save(); ctx.translate(k * 26, k * 7); ctx.rotate(-0.5); ctx.fillStyle = '#16161c'; ctx.fillRect(-4, -26, 12, 52); ctx.restore(); } ctx.restore();
    for (let k = 0; k < 7; k++) { const a = Math.PI * (1.1 + k * 0.13); circ(ctx, Math.cos(a) * (R + 20), Math.sin(a) * (R + 20), 4); ctx.fillStyle = '#5a3a00'; ctx.fill(); circ(ctx, Math.cos(a) * (R + 20) - 1, Math.sin(a) * (R + 20) - 1, 1.6); ctx.fillStyle = '#ffe08a'; ctx.fill(); }
    ctx.restore(); }
  function chips(ctx, t, o = {}) { const r = rng(o.seed ?? 3), n = o.n ?? 70; ctx.save();
    for (let i = 0; i < n; i++) { const life = 0.45 + r() * 0.4, ph = r() * life, u = ((t + ph) % life) / life, a = (o.dir ?? -2.4) + (r() - 0.5) * 1.0, sp = 400 + r() * 650;
      const x = Math.cos(a) * sp * u, y = Math.sin(a) * sp * u + 1100 * u * u, s = 1.5 + r() * 4.5; ctx.globalAlpha = (1 - u) * 0.95; ctx.beginPath(); ctx.ellipse(x, y, s * 1.4, s, a, 0, TAU); ctx.fillStyle = r() < 0.35 ? '#ffffff' : '#cfeeff'; ctx.fill(); }
    ctx.restore(); }
  const Saw = (o = {}) => E({ h: 400, in: o.in ?? 'none', sfx: { in: false }, qa: false, bleed: true, ...o }, (ctx, t) => { const y = typeof o.dy === 'function' ? o.dy(t) : 0; ctx.translate(0, y); saw(ctx, t, { ...o, cutY: o.cutY !== undefined ? o.cutY - y : undefined }); });
  /** wooden sled carrying an ice block with a mammoth inside; moves with o.moves */
  function sled(ctx, t, o = {}) { const w = o.w ?? 520, dd = Math.round(w * 0.13), H = 40, bw = o.bw ?? w * 0.86, bh = o.bh ?? w * 0.7; ctx.save();
    // soft ground shadow + darker contact under both runners
    ctx.save(); ctx.filter = 'blur(10px)'; ctx.beginPath(); ctx.ellipse(dd * 0.4, 2, w * 0.64, 26, 0, 0, TAU); ctx.fillStyle = 'rgba(0,10,30,.42)'; ctx.fill();
      ctx.filter = 'blur(3px)'; for (const [ox, oy] of [[0, 0], [dd, -dd * 0.5]]) { ctx.beginPath(); ctx.moveTo(-w / 2 - 6 + ox, oy + 1); ctx.lineTo(w / 2 + 14 + ox, oy + 1); ctx.strokeStyle = 'rgba(0,8,24,.55)'; ctx.lineWidth = 6; ctx.stroke(); } ctx.restore();
    const wood = (x0, y0, x1, y1, base) => lin(ctx, x0, y0, x1, y1, [[0, shade(base, 0.22)], [0.5, base], [1, shade(base, -0.35)]]);
    const grain = (x0, y0, ww, hh, n = 3) => { ctx.save(); ctx.strokeStyle = 'rgba(40,22,8,.28)'; ctx.lineWidth = 1.2; const r = rng(Math.round(x0 * 7 + y0)); for (let k = 0; k < n; k++) { const y = y0 + (k + 0.5) * hh / n; ctx.beginPath(); ctx.moveTo(x0, y); for (let x = x0; x <= x0 + ww; x += 30) ctx.lineTo(x, y + Math.sin(x * 0.05 + r() * 6) * 1.5); ctx.stroke(); } ctx.restore(); };
    // a runner: bent ash wood with a steel shoe, the front (right) curls up
    const runner = (ox, oy, dark) => { ctx.save(); ctx.translate(ox, oy);
      const p = () => { ctx.beginPath(); ctx.moveTo(-w / 2 - 12, 0); ctx.lineTo(w / 2 + 10, 0); ctx.bezierCurveTo(w / 2 + 62, 0, w / 2 + 74, -42, w / 2 + 42, -60); ctx.bezierCurveTo(w / 2 + 30, -66, w / 2 + 26, -54, w / 2 + 38, -50); ctx.bezierCurveTo(w / 2 + 52, -36, w / 2 + 44, -12, w / 2 + 10, -12); ctx.lineTo(-w / 2 - 6, -12); ctx.quadraticCurveTo(-w / 2 - 16, -8, -w / 2 - 12, 0); ctx.closePath(); };
      p(); ctx.fillStyle = wood(0, -14, 0, 0, dark ? '#5a3c22' : '#8a5e36'); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(30,16,6,.6)'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-w / 2 - 12, -1); ctx.lineTo(w / 2 + 10, -1); ctx.bezierCurveTo(w / 2 + 60, -1, w / 2 + 70, -40, w / 2 + 44, -58); ctx.strokeStyle = lin(ctx, 0, -4, 0, 2, [[0, '#e8eef6'], [1, '#5a6474']]); ctx.lineWidth = 4; ctx.stroke();
      ctx.restore(); };
    runner(dd, -dd * 0.5, true);
    // stanchions (posts) joining runners and deck, far ones first
    const posts = [-w * 0.38, 0, w * 0.38];
    for (const [ox, oy, dark] of [[dd, -dd * 0.5, true], [0, 0, false]]) for (const x of posts) { ctx.fillStyle = wood(x - 9 + ox, 0, x + 9 + ox, 0, dark ? '#4a3018' : '#7a5230'); ctx.fillRect(x - 8 + ox, oy - H + 10, 16, H - 20); ctx.strokeStyle = 'rgba(20,10,4,.5)'; ctx.lineWidth = 1.2; ctx.strokeRect(x - 8 + ox, oy - H + 10, 16, H - 20); }
    // deck: planks on top (parallelogram) + the thick front edge
    ctx.beginPath(); ctx.moveTo(-w / 2, -H); ctx.lineTo(w / 2, -H); ctx.lineTo(w / 2 + dd, -H - dd * 0.5); ctx.lineTo(-w / 2 + dd, -H - dd * 0.5); ctx.closePath(); ctx.fillStyle = wood(0, -H - dd * 0.5, 0, -H, '#b88a56'); ctx.fill();
    ctx.strokeStyle = 'rgba(40,22,8,.45)'; ctx.lineWidth = 1.5; for (let k = 1; k < 4; k++) { const f = k / 4; ctx.beginPath(); ctx.moveTo(-w / 2 + dd * f, -H - dd * 0.5 * f); ctx.lineTo(w / 2 + dd * f, -H - dd * 0.5 * f); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(w / 2, -H); ctx.lineTo(w / 2 + dd, -H - dd * 0.5); ctx.lineTo(w / 2 + dd, -H - dd * 0.5 + 14); ctx.lineTo(w / 2, -H + 14); ctx.closePath(); ctx.fillStyle = '#5a3a1e'; ctx.fill();
    ctx.fillStyle = wood(0, -H, 0, -H + 14, '#8a5e34'); ctx.fillRect(-w / 2, -H, w, 14); grain(-w / 2, -H, w, 14, 2); ctx.strokeStyle = 'rgba(30,16,6,.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(-w / 2, -H, w, 14);
    for (const x of [-w / 2 + 14, w / 2 - 14]) { circ(ctx, x, -H + 7, 3); ctx.fillStyle = '#c8ccd4'; ctx.fill(); }
    runner(0, 0, false);
    // the ice block sits on the deck, strapped down with two ratchet straps
    ctx.save(); ctx.translate(dd * 0.3, -H - dd * 0.15); M.iceBlock(ctx, t, { w: bw, h: bh, kind: o.kind ?? 'woolly', seed: o.seed, shadow: false, puddle: false });
      const bd = Math.round(bw * 0.15);
      for (const f of [-0.3, 0.3]) { const x = bw * f; ctx.save(); ctx.globalAlpha = 0.92;
        ctx.beginPath(); ctx.moveTo(x - 9, 0); ctx.lineTo(x - 9, -bh); ctx.lineTo(x - 9 + bd, -bh - bd); ctx.lineTo(x + 9 + bd, -bh - bd); ctx.lineTo(x + 9, -bh); ctx.lineTo(x + 9, 0); ctx.closePath();
        ctx.fillStyle = lin(ctx, x - 9, 0, x + 9, 0, [[0, '#a8341c'], [0.5, '#e8582a'], [1, '#9a2c16']]); ctx.fill(); ctx.strokeStyle = 'rgba(60,10,0,.5)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x - 7, -bh + 4, 3, bh - 8);
        rr(ctx, x - 13, -bh * 0.42, 26, 30, 4); ctx.fillStyle = lin(ctx, x - 13, 0, x + 13, 0, [[0, '#6a727e'], [0.5, '#dfe4ea'], [1, '#5a626e']]); ctx.fill(); ctx.strokeStyle = 'rgba(20,24,30,.7)'; ctx.stroke(); ctx.restore(); }
    ctx.restore();
    // tow rope from the curled front: twisted hemp, sagging
    ctx.save(); ctx.lineCap = 'round'; const rp = () => { ctx.beginPath(); ctx.moveTo(w / 2 + 40, -50); ctx.quadraticCurveTo(w / 2 + 150, 10, w / 2 + 320, -6); };
      rp(); ctx.strokeStyle = '#5a4224'; ctx.lineWidth = 8; ctx.stroke(); rp(); ctx.setLineDash([6, 6]); ctx.strokeStyle = '#b08a52'; ctx.lineWidth = 5; ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    ctx.restore(); }
  const Sled = (o = {}) => E({ h: (o.w ?? 520) * 0.85, in: o.in ?? 'none', sfx: { in: false }, ...o , s: 1}, (ctx, t) => { ctx.scale(o.s ?? 1, o.s ?? 1); sled(ctx, t, o); });

  // ---------------------------------------------------------------- smartphone with a voice message from a hidden number
  function phoneMsg(ctx, t, o = {}, talk = 0, sp = 0) { const w = 330, h = 640, TH = 16;
    // real phone: soft cast shadow, titanium side band (thickness seen on the right), polished frame, black bezel, glass
    ctx.save(); ctx.filter = 'blur(22px)'; rr(ctx, -w / 2 + 26, -h / 2 + 30, w, h, 54); ctx.fillStyle = 'rgba(0,0,10,.5)'; ctx.fill(); ctx.restore();
    rr(ctx, -w / 2 + TH, -h / 2 + TH * 0.55, w, h, 54); ctx.fillStyle = lin(ctx, w / 2 - 10, 0, w / 2 + TH, 0, [[0, '#3a3c44'], [0.4, '#9a9ca6'], [0.7, '#e4e6ec'], [1, '#5a5c66']]); ctx.fill();
    for (const [y, L] of [[-h * 0.24, 70], [-h * 0.08, 46]]) { rr(ctx, w / 2 + TH - 3, y, 6, L, 3); ctx.fillStyle = lin(ctx, w / 2 + TH - 3, 0, w / 2 + TH + 3, 0, [[0, '#8a8c96'], [1, '#d8dae2']]); ctx.fill(); }
    rr(ctx, -w / 2, -h / 2, w, h, 52); ctx.fillStyle = lin(ctx, -w / 2, -h / 2, w / 2, h / 2, [[0, '#e8eaee'], [0.25, '#8a8e98'], [0.5, '#c8ccd4'], [0.8, '#6a6e78'], [1, '#b8bcc4']]); ctx.fill();
    rr(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 48); ctx.fillStyle = '#050507'; ctx.fill();
    rr(ctx, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 40); ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#050a1e'], [0.45, '#123068'], [0.75, '#2e5e9e'], [1, '#c8dcf0']]); ctx.fill();
    ctx.save(); rr(ctx, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 40); ctx.clip();
    // wallpaper photo: stars, a blurred aurora, a snowy floe with a tiny penguin
    const rs = rng(19); for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + rs() * 0.6})`; ctx.fillRect(-w / 2 + rs() * w, -h / 2 + rs() * h * 0.5, 1.4, 1.4); }
    ctx.save(); ctx.filter = 'blur(16px)'; ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-w / 2, -h * 0.15 + k * 18); ctx.bezierCurveTo(-60, -h * 0.32 + k * 10, 60, -h * 0.05, w / 2, -h * 0.22 + k * 12); ctx.lineTo(w / 2, -h * 0.1); ctx.lineTo(-w / 2, -h * 0.02); ctx.closePath(); ctx.fillStyle = `rgba(${k ? '140,90,255' : '60,255,170'},${0.22 - k * 0.05})`; ctx.fill(); } ctx.restore();
    ctx.fillStyle = lin(ctx, 0, h * 0.28, 0, h / 2, [[0, '#dfeaf6'], [1, '#9ab0cc']]); ctx.beginPath(); ctx.moveTo(-w / 2, h * 0.36); ctx.quadraticCurveTo(0, h * 0.27, w / 2, h * 0.34); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(90, h / 2 - 46); ell(ctx, 0, 6, 46, 8); ctx.fillStyle = 'rgba(40,60,90,.3)'; ctx.fill(); M.penguin(ctx, t, { s: 0.4 }); ctx.restore();
    rr(ctx, -52, -h / 2 + 26, 104, 28, 14); ctx.fillStyle = '#000'; ctx.fill(); circ(ctx, 34, -h / 2 + 40, 5); ctx.fillStyle = '#10141e'; ctx.fill();   // dynamic island + camera
    text(ctx, '9:41', 0, -h / 2 + 108, { size: 66, color: 'rgba(255,255,255,.95)', ow: 0, shadow: 0 });
    // message bubble
    const bx = -w / 2 + 30, by = -110, bw = w - 60, bh = 210; ctx.save(); ctx.filter = 'blur(10px)'; rr(ctx, bx, by + 8, bw, bh, 28); ctx.fillStyle = 'rgba(0,0,20,.35)'; ctx.fill(); ctx.restore(); rr(ctx, bx, by, bw, bh, 28); ctx.fillStyle = 'rgba(246,248,252,.9)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; ctx.stroke();
    circ(ctx, bx + 46, by + 50, 28); ctx.fillStyle = '#2a2f44'; ctx.fill(); text(ctx, '?', bx + 46, by + 52, { size: 34, color: '#ffffff', ow: 0, shadow: 0 });
    text(ctx, 'NÚMERO', bx + 150, by + 36, { size: 26, color: C.navy, ow: 0, shadow: 0 }); text(ctx, 'OCULTO', bx + 150, by + 66, { size: 26, color: C.red, ow: 0, shadow: 0 });
    text(ctx, o.sub ?? 'MENSAJE DE VOZ', bx + bw / 2, by + 112, { size: 22, color: '#6a7088', ow: 0, shadow: 0 });
    // play button + live waveform
    circ(ctx, bx + 40, by + 168, 24); ctx.fillStyle = C.green; ctx.fill(); ctx.beginPath(); if (sp > 0.2) { ctx.fillStyle = '#fff'; ctx.fillRect(bx + 31, by + 156, 6, 24); ctx.fillRect(bx + 43, by + 156, 6, 24); } else { ctx.moveTo(bx + 33, by + 154); ctx.lineTo(bx + 53, by + 168); ctx.lineTo(bx + 33, by + 182); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); }
    const r = rng(11); for (let i = 0; i < 22; i++) { const x = bx + 80 + i * 8.6, amp = (0.25 + r() * 0.75) * (6 + 34 * clamp(talk * 1.8 * (0.6 + 0.4 * Math.sin(t * 20 + i)))); ctx.fillStyle = sp > 0.2 && i < 22 * ((t * 0.3) % 1) ? C.green : '#b8c0d0'; rr(ctx, x, by + 168 - amp / 2, 5, amp, 2.5); ctx.fill(); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w * 0.1, -h / 2); ctx.lineTo(-w / 2, h * 0.15); ctx.closePath(); ctx.fillStyle = lin(ctx, -w / 2, -h / 2, 0, 0, [[0, 'rgba(255,255,255,.16)'], [1, 'rgba(255,255,255,0)']]); ctx.fill(); ctx.restore();
    ctx.restore(); }
  const PhoneMsg = (o = {}) => E({ hud: true, z: 72, in: o.in ?? 'popCard', h: 660, keepOut: true, ...o , s: 1}, (ctx, t, me, st, S) => { const k = o.key ?? 'ladron'; const sh = o.buzz ? Math.sin(t * 60) * 3 * clamp(1 - ((t - (o.buzzAt ?? 0)) / 0.8)) : 0; ctx.translate(sh, 0); ctx.rotate(o.rot ?? -0.03); ctx.scale(o.s ?? 1, o.s ?? 1); phoneMsg(ctx, t, o, talkOf(S, t, k), speakingOf(S, t, k)); });

  // ---------------------------------------------------------------- the Alaska receipt (three reefer trucks)
  function receipt(ctx, t, o = {}) { const w = 360, h = 520; ctx.save(); ctx.rotate(o.rot ?? 0.04);
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); for (let x = -w / 2; x <= w / 2; x += 20) ctx.lineTo(x + 10, -h / 2 + (((x / 20) | 0) % 2 ? 8 : 0)); ctx.lineTo(w / 2, h / 2); for (let x = w / 2; x >= -w / 2; x -= 20) ctx.lineTo(x - 10, h / 2 - (((x / 20) | 0) % 2 ? 8 : 0)); ctx.closePath();
    soft(ctx, () => { ctx.fillStyle = '#fbfaf4'; ctx.fill(); }, 20, 10); ctx.fillStyle = lin(ctx, -w / 2, -h / 2, w / 2, h / 2, [[0, '#ffffff'], [0.6, '#f6f2e6'], [1, '#e4dcc8']]); ctx.fill();
    // crumples
    ctx.strokeStyle = 'rgba(150,130,100,.22)'; ctx.lineWidth = 2; for (const [a, b, c, d] of [[-150, -120, 140, -80], [-160, 60, 150, 110], [-40, -250, 20, 250]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
    text(ctx, 'PUERTO DE ALASKA', 0, -h / 2 + 44, { size: 28, color: '#2a2f44', ow: 0, shadow: 0 }); text(ctx, 'ALQUILER', 0, -h / 2 + 80, { size: 22, color: '#6a7088', ow: 0, shadow: 0 });
    const rows = [['3 CAMIONES', '×3'], ['FRIGORÍFICOS', '-25°'], ['DEPÓSITO', 'XXL'], ['FRONTERAS', '0']]; const rev = o.reveal ?? 1;
    rows.forEach(([a, b], i) => { if (rev * 4 < i + 0.3) return; const y = -h / 2 + 140 + i * 58; text(ctx, a, -w / 2 + 30, y, { size: 26, color: i === 2 ? C.red : '#2a2f44', ow: 0, shadow: 0, align: 'left' }); text(ctx, b, w / 2 - 30, y, { size: 26, color: i === 2 ? C.red : '#2a2f44', ow: 0, shadow: 0, align: 'right' }); });
    ctx.beginPath(); ctx.moveTo(-w / 2 + 24, h / 2 - 160); ctx.lineTo(w / 2 - 24, h / 2 - 160); ctx.strokeStyle = 'rgba(40,40,50,.6)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
    // a tiny reefer truck icon
    ctx.save(); ctx.translate(-30, h / 2 - 96); rr(ctx, -70, -34, 110, 52, 6); ctx.fillStyle = '#eef4fb'; ctx.fill(); ctx.strokeStyle = '#2a2f44'; ctx.lineWidth = 3; ctx.stroke(); rr(ctx, 42, -20, 44, 38, 6); ctx.fillStyle = '#3a7ad8'; ctx.fill(); ctx.stroke(); for (const x of [-46, 14, 64]) { circ(ctx, x, 22, 11); ctx.fillStyle = '#1c2236'; ctx.fill(); }
    ctx.save(); ctx.translate(-16, -10); ctx.strokeStyle = '#3a9ad8'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let k = 0; k < 6; k++) { ctx.save(); ctx.rotate(k * Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -13); ctx.moveTo(0, -8); ctx.lineTo(-4, -12); ctx.moveTo(0, -8); ctx.lineTo(4, -12); ctx.stroke(); ctx.restore(); } ctx.restore(); ctx.restore(); text(ctx, '×3', 100, h / 2 - 96, { size: 44, color: C.red, ow: 0, shadow: 0 });
    ctx.restore(); }
  const Receipt = (o = {}) => E({ in: 'flip', h: 560, ...o, onBake: (me, S, T) => { me._r0 = T(o.revealAt ?? 0); } }, (ctx, t, me) => receipt(ctx, t, { ...o, reveal: clamp((t - me._r0) / 1.4) }));

  // ---------------------------------------------------------------- AIFA monolith with the mammoth logo
  function mamIcon(ctx, s = 1, col = '#ffffff') { ctx.save(); ctx.scale(s, s); ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(-60, 30); ctx.bezierCurveTo(-70, -10, -50, -44, -10, -46); ctx.bezierCurveTo(20, -60, 50, -50, 58, -26); ctx.bezierCurveTo(74, -14, 74, 10, 70, 30); ctx.quadraticCurveTo(78, 52, 64, 64); ctx.quadraticCurveTo(56, 70, 56, 60); ctx.quadraticCurveTo(64, 50, 58, 36); ctx.lineTo(54, 60); ctx.lineTo(42, 60); ctx.lineTo(42, 24); ctx.lineTo(-34, 26); ctx.lineTo(-34, 60); ctx.lineTo(-48, 60); ctx.lineTo(-50, 30); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(60, 18); ctx.quadraticCurveTo(96, 30, 92, 0); ctx.lineWidth = 7; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore(); }
  function aifaLogo(ctx, t, o = {}) { const w = 300, h = 520, D = 46, B = 40; // monument sign: concrete plinth, stone-clad slab with an aluminium frame, enamel emblem, raised letters, uplights
    M.shadowE(ctx, 40, 2, 230, 24, 0.5);
    // plinth (box with depth)
    ctx.beginPath(); ctx.moveTo(w / 2 + 20, 0); ctx.lineTo(w / 2 + 20 + D, -D * 0.5); ctx.lineTo(w / 2 + 20 + D, -B - D * 0.5); ctx.lineTo(w / 2 + 20, -B); ctx.closePath(); ctx.fillStyle = '#6c6a66'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-w / 2 - 20, -B); ctx.lineTo(-w / 2 - 20 + D, -B - D * 0.5); ctx.lineTo(w / 2 + 20 + D, -B - D * 0.5); ctx.lineTo(w / 2 + 20, -B); ctx.closePath(); ctx.fillStyle = '#c4c0b8'; ctx.fill();
    ctx.fillStyle = lin(ctx, 0, -B, 0, 0, [[0, '#a8a49c'], [1, '#86827a']]); ctx.fillRect(-w / 2 - 20, -B, w + 40, B);
    const rs = rng(21); for (let i = 0; i < 120; i++) { ctx.fillStyle = `rgba(${rs() < 0.5 ? '255,255,255' : '40,36,30'},${0.05 + rs() * 0.08})`; ctx.fillRect(-w / 2 - 20 + rs() * (w + 40), -B + rs() * B, 2, 2); }
    ctx.translate(0, -B);
    // slab side (depth) and top
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, -h - 40); ctx.lineTo(w / 2 + D, -h - 40 - D * 0.5); ctx.lineTo(w / 2 + D, -D * 0.5); ctx.closePath(); ctx.fillStyle = lin(ctx, w / 2, 0, w / 2 + D, 0, [[0, '#8e8676'], [1, '#6e6858']]); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-w / 2, -h); ctx.lineTo(-w / 2 + D, -h - D * 0.5); ctx.lineTo(w / 2 + D, -h - 40 - D * 0.5); ctx.lineTo(w / 2, -h - 40); ctx.closePath(); ctx.fillStyle = '#ece6da'; ctx.fill();
    // front face: stone panels with fine joints, lit from the upper left
    const fp = () => { ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -h); ctx.lineTo(w / 2, -h - 40); ctx.lineTo(w / 2, 0); ctx.closePath(); };
    fp(); ctx.fillStyle = lin(ctx, -w / 2, -h, w / 2, 0, [[0, '#f1ebdf'], [0.55, '#dcd3c2'], [1, '#b9af9c']]); ctx.fill();
    ctx.save(); fp(); ctx.clip();
      for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(${rs() < 0.5 ? '255,255,250' : '90,80,60'},${0.04 + rs() * 0.07})`; ctx.beginPath(); ctx.ellipse(-w / 2 + rs() * w, -rs() * (h + 40), 1 + rs() * 5, 1 + rs() * 2, rs() * 3, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(110,98,78,.35)'; ctx.lineWidth = 1.4; for (const y of [-130, -260, -390]) { ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(w / 2, y - 40 * (1 - 0)); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, -h - 40); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = lin(ctx, 0, -40, 0, 0, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(40,30,20,.18)']]); ctx.fillRect(-w / 2, -40, w, 40);
    ctx.restore();
    // brushed aluminium frame
    fp(); ctx.strokeStyle = lin(ctx, -w / 2, -h, w / 2, 0, [[0, '#f6f8fa'], [0.4, '#9aa2ac'], [0.7, '#e2e6ea'], [1, '#7a828c']]); ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.stroke();
    // enamel emblem with a metal bezel
    const ey = -h * 0.62; ctx.save(); ctx.shadowColor = 'rgba(30,20,10,.45)'; ctx.shadowBlur = 16; ctx.shadowOffsetX = 6; ctx.shadowOffsetY = 8; circ(ctx, 0, ey, 112); ctx.fillStyle = '#9aa2ac'; ctx.fill(); ctx.restore();
    circ(ctx, 0, ey, 112); ctx.fillStyle = lin(ctx, -100, ey - 100, 100, ey + 100, [[0, '#ffffff'], [0.5, '#a9b1bb'], [1, '#6c747e']]); ctx.fill();
    circ(ctx, 0, ey, 102); ctx.fillStyle = rad(ctx, -34, ey - 36, 8, 120, [[0, '#3cbc80'], [0.6, '#108a52'], [1, '#064a2a']]); ctx.fill();
    ctx.save(); ctx.translate(4, ey + 5); mamIcon(ctx, 1.05, 'rgba(0,30,15,.45)'); ctx.restore();
    ctx.save(); ctx.translate(0, ey); mamIcon(ctx, 1.05, '#fbfbf6'); ctx.restore();
    ctx.save(); circ(ctx, 0, ey, 102); ctx.clip(); ctx.beginPath(); ctx.ellipse(-30, ey - 52, 70, 34, -0.5, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill(); ctx.restore();
    // raised letters: dark side, then the face
    text(ctx, 'AIFA', 4, -h * 0.25 + 5, { size: 66, color: '#04301a', ow: 0, shadow: 0 }); text(ctx, 'AIFA', 0, -h * 0.25, { size: 66, color: '#0e6a3e', ow: 0, shadow: 0 });
    text(ctx, 'FELIPE ÁNGELES', 2, -h * 0.12 + 2, { size: 26, color: 'rgba(30,24,16,.5)', ow: 0, shadow: 0 }); text(ctx, 'FELIPE ÁNGELES', 0, -h * 0.12, { size: 26, color: '#4a4436', ow: 0, shadow: 0 });
    // ground uplights: two fixtures with warm light washing the stone
    for (const lx of [-w * 0.32, w * 0.32]) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.moveTo(lx - 10, 0); ctx.lineTo(lx - 50, -h * 0.55); ctx.lineTo(lx + 50, -h * 0.55); ctx.lineTo(lx + 10, 0); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, 0, 0, -h * 0.55, [[0, 'rgba(255,230,170,.26)'], [1, 'rgba(255,230,170,0)']]); ctx.fill(); ctx.restore();
      rr(ctx, lx - 16, B * 0 - 2, 32, 12, 4); ctx.fillStyle = '#2a2c30'; ctx.fill(); rr(ctx, lx - 10, -1, 20, 4, 2); ctx.fillStyle = '#ffe9b0'; ctx.fill(); } }
  const AifaLogo = (o = {}) => E({ h: 600 * (o.s ?? 1), in: o.in ?? 'rise', ...o , s: 1}, (ctx, t) => { ctx.scale(o.s ?? 1, o.s ?? 1); aifaLogo(ctx, t, o); });

  // ---------------------------------------------------------------- museum vitrine with a Columbian mammoth fossil
  const Vitrine = (o = {}) => E({ h: 720 * (o.s ?? 1), in: o.in ?? 'rise', ...o , s: 1}, (ctx, t) => { const s = o.s ?? 1; ctx.scale(s, s); const w = 1000, h = 640;
    M.shadowE(ctx, 0, 0, w * 0.55, 24, 0.45); rr(ctx, -w / 2 - 20, -70, w + 40, 70, 8); ctx.fillStyle = lin(ctx, 0, -70, 0, 0, [[0, '#3a3240'], [1, '#1a161e']]); ctx.fill();
    ctx.save(); ctx.translate(-20, -70); M.fossil(ctx, t, { s: 0.88, base: false }); ctx.restore();
    // glass
    ctx.fillStyle = 'rgba(200,230,255,.10)'; ctx.fillRect(-w / 2, -70 - h, w, h); ctx.strokeStyle = 'rgba(230,245,255,.7)'; ctx.lineWidth = 4; ctx.strokeRect(-w / 2, -70 - h, w, h);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const u = (t * 0.12) % 1.4; const gx = -w / 2 + u * w * 1.4; ctx.beginPath(); ctx.moveTo(gx, -70 - h); ctx.lineTo(gx + 70, -70 - h); ctx.lineTo(gx - 120, -70); ctx.lineTo(gx - 190, -70); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fill(); ctx.restore();
    slab(ctx, () => rr(ctx, -170, -50, 340, 40, 8), '#f4ecd8', { depth: 3, box: [-170, -50, 340, 40] }); text(ctx, 'MAMUT COLOMBINO · FÓSIL', 0, -29, { size: 22, color: '#4a3a20', ow: 0, shadow: 0 }); });

  // ---------------------------------------------------------------- Tultepec mammoth trap (pit with bones, hunters' marks)
  function trapPic(ctx, t, S, w, h) { ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#9ab8d8'], [0.35, '#d8c8a8'], [1, '#8a6a48']]); ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#b89a70'; ctx.fillRect(-w / 2, -h / 2 + h * 0.3, w, h); // ground
    ell(ctx, 0, 40, w * 0.4, h * 0.26); ctx.fillStyle = lin(ctx, 0, -40, 0, 120, [[0, '#4a3424'], [1, '#7a5a3a']]); ctx.fill(); // pit
    ctx.save(); ell(ctx, 0, 40, w * 0.4, h * 0.26); ctx.clip(); ctx.translate(-20, 110); M.fossil(ctx, t, { s: 0.36, base: false }); ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, 40, w * 0.4, h * 0.26, 0, Math.PI, TAU); ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 6; ctx.stroke();
    slab(ctx, () => rr(ctx, -w / 2 + 20, h / 2 - 70, w - 40, 50, 12), '#ffffff', { depth: 4, box: [-w / 2 + 20, h / 2 - 70, w - 40, 50] }); text(ctx, 'TULTEPEC · HACE 15.000 AÑOS', 0, h / 2 - 44, { size: 26, color: C.navy, ow: 0, shadow: 0 }); }

  // ---------------------------------------------------------------- microscope + the woolly mouse
  function microscope(ctx, t, o = {}) { M.shadowE(ctx, 0, 0, 170, 18, 0.45);
    rr(ctx, -150, -40, 300, 40, 14); ctx.fillStyle = lin(ctx, 0, -40, 0, 0, [[0, '#f2f4f8'], [1, '#9aa2b2']]); ctx.fill();
    ctx.beginPath(); ctx.moveTo(60, -40); ctx.quadraticCurveTo(130, -200, 40, -360); ctx.lineWidth = 56; ctx.strokeStyle = lin(ctx, 20, 0, 120, 0, [[0, '#e8ecf2'], [1, '#8a92a2']]); ctx.lineCap = 'round'; ctx.stroke();
    rr(ctx, -110, -200, 200, 22, 8); ctx.fillStyle = '#2a2f3c'; ctx.fill(); // stage
    ctx.save(); ctx.translate(-10, -420); ctx.rotate(-0.35); rr(ctx, -34, 0, 68, 240, 22); ctx.fillStyle = lin(ctx, -34, 0, 34, 0, [[0, '#c8ced8'], [0.4, '#ffffff'], [1, '#7a8292']]); ctx.fill(); rr(ctx, -22, -70, 44, 80, 14); ctx.fillStyle = '#2a2f3c'; ctx.fill(); rr(ctx, -26, 230, 52, 50, 10); ctx.fillStyle = '#3a404e'; ctx.fill(); ctx.restore();
    circ(ctx, 110, -150, 24); ctx.fillStyle = '#3a404e'; ctx.fill(); circ(ctx, 110, -150, 12); ctx.fillStyle = '#9aa2b2'; ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ell(ctx, -10, -205, 40, 10); ctx.fillStyle = 'rgba(160,220,255,.5)'; ctx.fill(); ctx.restore(); }
  const Microscope = (o = {}) => E({ h: 560 * (o.s ?? 1), in: o.in ?? 'rise', ...o , s: 1}, (ctx, t) => { ctx.scale(o.s ?? 1, o.s ?? 1); microscope(ctx, t, o); });
  /** the woolly mouse: long, curly, cream fur; origin = feet */
  // the woolly mouse (2025): a real lab mouse with long golden-brown wavy fur; cached fur body, animated head, whiskers, breathing, tail
  let MOUSE_SPR = null;
  function mouseFur() { if (MOUSE_SPR) return MOUSE_SPR; const OX = 170, OY = 190, W = 330, H = 210, S2 = 2, cv = createCanvas(W * S2, H * S2), g = cv.getContext('2d'); g.scale(S2, S2); g.translate(OX, OY);
    g.beginPath(); g.ellipse(-10, -78, 118, 74, 0, 0, TAU); g.fillStyle = rad(g, -40, -120, 10, 150, [[0, '#c8a060'], [0.6, '#8a6436'], [1, '#4a3218']]); g.fill();
    const r = rng(9), L = []; for (let i = 0; i < 1400; i++) { const a = r() * TAU, q = Math.sqrt(r()); const x = -10 + Math.cos(a) * 122 * q, y = -78 + Math.sin(a) * 78 * q; L.push([x, y, r()]); }
    L.sort((a, b) => a[1] - b[1]);
    for (const [x, y, q] of L) { const lit = clamp(1 - Math.hypot(x + 50, y + 150) / 230); const ang = Math.PI / 2 + 0.9 + (x / 140) * -0.5 + (q - 0.5) * 0.7;
      M.lock(g, x, y, ang, 26 + q * 30, 5 + q * 3, mix('#5a3c1c', '#8a6232', lit), mix('#b88a4a', '#f4d79a', lit), 0.3 + lit * 0.5, Math.floor(q * 1e6)); }
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = lin(g, 0, -160, 0, 0, [[0, 'rgba(255,240,200,.12)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(30,18,6,.35)']]); g.fillRect(-180, -190, 360, 200); g.restore();
    MOUSE_SPR = { cv, OX, OY, W, H }; return MOUSE_SPR; }
  function mouse(ctx, t, o = {}) { const s = o.s ?? 1, f = o.flip ? -1 : 1; ctx.save(); ctx.scale(f * s, s); const br = Math.sin(t * 3.2) * 0.015, sniff = Math.sin(t * 9) * 0.5 + 0.5;
    ctx.save(); ctx.filter = 'blur(8px)'; ctx.beginPath(); ctx.ellipse(10, 0, 140, 12, 0, 0, TAU); ctx.fillStyle = 'rgba(10,8,6,.4)'; ctx.fill(); ctx.restore();
    // tail: pink, scaly rings, tapering
    { const P = []; for (let i = 0; i <= 24; i++) { const u = i / 24; P.push([-118 - u * 120, -26 - Math.sin(u * 2.6 + Math.sin(t * 1.5) * 0.4) * 46 * u]); }
      for (let i = 1; i < P.length; i++) { const u = i / 24; ctx.beginPath(); ctx.moveTo(...P[i - 1]); ctx.lineTo(...P[i]); ctx.strokeStyle = mix('#e0a094', '#c88078', u); ctx.lineWidth = 11 * (1 - u) + 3; ctx.lineCap = 'round'; ctx.stroke(); ctx.beginPath(); ctx.arc(P[i][0], P[i][1], (11 * (1 - u) + 3) / 2, -1.2, 1.2); ctx.strokeStyle = 'rgba(120,60,50,.25)'; ctx.lineWidth = 1; ctx.stroke(); } }
    // pink feet
    for (const [x, d] of [[-70, 0], [30, 0], [-40, -6], [60, -6]]) { ctx.beginPath(); ctx.ellipse(x, -4 + d, 20, 7, 0, 0, TAU); ctx.fillStyle = d ? '#c8857c' : '#eaa49a'; ctx.fill(); for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + 12 + k * 3, -2 + d, 2.2, 0, TAU); ctx.fillStyle = '#f0b4aa'; ctx.fill(); } }
    // body fur (breathing)
    const F = mouseFur(); ctx.save(); ctx.scale(1 + br, 1 - br); ctx.drawImage(F.cv, -F.OX, -F.OY, F.W, F.H); ctx.restore();
    // head: furry, pointed snout, big translucent ears, shiny black eye, pink nose that sniffs, whiskers
    ctx.save(); ctx.translate(92, -104); ctx.rotate(Math.sin(t * 0.8) * 0.04);
      for (const [ex, ey, far] of [[-34, -52, 1], [4, -60, 0]]) { ctx.beginPath(); ctx.ellipse(ex, ey, 30, 34, -0.3, 0, TAU); ctx.fillStyle = far ? '#b8786e' : '#e8a69a'; ctx.fill(); ctx.beginPath(); ctx.ellipse(ex + 3, ey + 3, 20, 24, -0.3, 0, TAU); ctx.fillStyle = rad(ctx, ex + 3, ey + 3, 2, 24, [[0, 'rgba(255,190,180,.95)'], [1, 'rgba(200,110,100,.9)']]); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(-60, -20); ctx.bezierCurveTo(-60, -66, 10, -70, 40, -30); ctx.bezierCurveTo(70, -12, 84, 4, 80, 10); ctx.bezierCurveTo(60, 26, -10, 36, -50, 20); ctx.closePath(); ctx.fillStyle = rad(ctx, -10, -40, 4, 90, [[0, '#d8b072'], [0.6, '#a07840'], [1, '#5a3c1c']]); ctx.fill();
      const rh = rng(4); for (let i = 0; i < 220; i++) { const x = -56 + rh() * 120, y = -50 + rh() * 70; if (x > 40 && y < -20 + (x - 40) * 0.6) continue; M.lock(ctx, x, y, Math.PI + 0.4 + (rh() - 0.5) * 0.6, 10 + rh() * 12, 3.5, '#6a4824', mix('#b8904e', '#f0d090', rh()), 0.4, i * 7 + 1); }
      ctx.beginPath(); ctx.arc(22, -26, 8, 0, TAU); ctx.fillStyle = rad(ctx, 20, -28, 1, 9, [[0, '#3a2a30'], [1, '#050306']]); ctx.fill(); ctx.beginPath(); ctx.arc(19, -29, 2.6, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(80, 8 + sniff, 8, 6, 0.3, 0, TAU); ctx.fillStyle = rad(ctx, 78, 6, 1, 9, [[0, '#ffb8c0'], [1, '#d0707e']]); ctx.fill();
      ctx.strokeStyle = 'rgba(250,245,235,.75)'; ctx.lineWidth = 1.1; for (const [a, L] of [[-0.25, 70], [-0.05, 80], [0.15, 74], [0.35, 60]]) { ctx.beginPath(); ctx.moveTo(66, 10); ctx.quadraticCurveTo(66 + Math.cos(a) * L * 0.5, 10 + Math.sin(a) * L * 0.5 - 6 + sniff * 2, 66 + Math.cos(a) * L, 10 + Math.sin(a) * L + sniff * 3); ctx.stroke(); }
    ctx.restore(); ctx.restore(); }
  const Mouse = (o = {}) => E({ h: 230 * (o.s ?? 1), in: o.in ?? 'popGlow', character: true, ...o , s: 1}, (ctx, t) => mouse(ctx, t, o));
  /** microscope screen panel with the hairs (o.mouse shows the mouse fur) */
  // ---------------------------------------------------------------- what you see through a real microscope: round field of view, brightfield light,
  // soft focus, eyepiece vignette, a measuring reticle. content(ctx, R, t) draws the specimen inside the circle.
  function scopeView(ctx, t, w, h, content, o = {}) { const R = Math.min(w, h) * 0.45;
    ctx.fillStyle = '#05070c'; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.save(); circ(ctx, 0, 0, R); ctx.clip();
    ctx.fillStyle = rad(ctx, -R * 0.15, -R * 0.2, 4, R * 1.05, o.bg ?? [[0, '#fbf6ea'], [0.55, '#efe4cc'], [0.85, '#cdbb98'], [1, '#7a6a52']]); ctx.fillRect(-R, -R, 2 * R, 2 * R);
    const rd = rng(77); ctx.save(); ctx.filter = 'blur(6px)'; for (let i = 0; i < 26; i++) { circ(ctx, (rd() - 0.5) * 2 * R, (rd() - 0.5) * 2 * R, 6 + rd() * 22); ctx.fillStyle = `rgba(120,96,60,${0.03 + rd() * 0.05})`; ctx.fill(); } ctx.restore();   // out-of-focus debris
    ctx.save(); ctx.translate(Math.sin(t * 0.3) * 4, Math.cos(t * 0.25) * 3); content(ctx, R, t); ctx.restore();   // the slide drifts very slightly
    // eyepiece vignette + a faint coloured fringe at the rim (chromatic aberration)
    ctx.fillStyle = rad(ctx, 0, 0, R * 0.62, R, [[0, 'rgba(0,0,0,0)'], [0.75, 'rgba(20,14,6,.25)'], [1, 'rgba(0,0,0,.92)']]); ctx.fillRect(-R, -R, 2 * R, 2 * R);
    ctx.restore();
    circ(ctx, 0, 0, R - 2); ctx.strokeStyle = 'rgba(120,180,255,.25)'; ctx.lineWidth = 3; ctx.stroke();
    // reticle: scale bar with ticks (bottom right inside the field)
    ctx.save(); ctx.strokeStyle = 'rgba(30,30,36,.75)'; ctx.lineWidth = 2; const bx = R * 0.12, by = R * 0.62; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + R * 0.42, by); for (let k = 0; k <= 10; k++) { const x = bx + k * R * 0.042; ctx.moveTo(x, by); ctx.lineTo(x, by - (k % 5 ? 6 : 12)); } ctx.stroke(); ctx.restore(); }
  // cells (mammoth cell nuclei put into mouse eggs, 2019): stained cells, granular cytoplasm, nuclei; one nucleus glows faintly = "un poquito"
  const cellsPic = (ctx, t, S, w, h) => scopeView(ctx, t, w, h, (ctx, R, t) => { const r = rng(41);
    const cells = [[0, 0, 62, 52, 0.2, true], [-R * 0.55, -R * 0.25, 48, 40, 1.1], [R * 0.5, -R * 0.35, 52, 42, -0.6], [-R * 0.35, R * 0.45, 44, 38, 0.5], [R * 0.45, R * 0.35, 50, 44, 2.1], [-R * 0.05, -R * 0.66, 40, 34, 0.9], [R * 0.8, R * 0.02, 36, 32, 0.3], [-R * 0.82, R * 0.1, 38, 30, 1.7]];
    for (const [x, y, rx, ry, a, hero] of cells) { ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, 0, rx + 10, ry + 10, 0, 0, TAU); ctx.fillStyle = 'rgba(230,214,190,.55)'; ctx.fill();   // zona: clear halo
      ctx.beginPath(); ctx.ellipse(0, 0, rx + 10, ry + 10, 0, 0, TAU); ctx.strokeStyle = 'rgba(140,110,80,.35)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fillStyle = rad(ctx, -rx * 0.3, -ry * 0.3, 2, rx * 1.1, [[0, 'rgba(236,196,214,.9)'], [0.7, 'rgba(206,150,182,.9)'], [1, 'rgba(160,96,140,.95)']]); ctx.fill();
      ctx.save(); ctx.clip(); for (let k = 0; k < 120; k++) { circ(ctx, (r() - 0.5) * 2 * rx, (r() - 0.5) * 2 * ry, 0.8 + r() * 1.8); ctx.fillStyle = `rgba(110,50,90,${0.15 + r() * 0.25})`; ctx.fill(); } ctx.restore();
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.strokeStyle = 'rgba(90,40,70,.7)'; ctx.lineWidth = 2.2; ctx.stroke();
      const nx = rx * 0.15, ny = -ry * 0.1, nr = rx * 0.34; ctx.beginPath(); ctx.ellipse(nx, ny, nr, nr * 0.86, 0, 0, TAU); ctx.fillStyle = rad(ctx, nx - 4, ny - 4, 1, nr, [[0, '#7a4a9a'], [1, '#3a1a5a']]); ctx.fill(); ctx.strokeStyle = 'rgba(30,10,40,.6)'; ctx.lineWidth = 1.5; ctx.stroke();
      circ(ctx, nx + nr * 0.25, ny - nr * 0.2, nr * 0.22); ctx.fillStyle = '#26103a'; ctx.fill();
      if (hero) { const pulse = 0.45 + 0.55 * Math.max(0, Math.sin(t * 2.4)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = 'blur(6px)'; ctx.beginPath(); ctx.ellipse(nx, ny, nr * 1.25, nr * 1.1, 0, 0, TAU); ctx.fillStyle = `rgba(90,255,150,${0.55 * pulse})`; ctx.fill(); ctx.filter = 'none';
        ctx.beginPath(); ctx.ellipse(nx, ny, nr, nr * 0.86, 0, 0, TAU); ctx.fillStyle = `rgba(160,255,190,${0.45 * pulse})`; ctx.fill(); ctx.restore(); }
      ctx.restore(); } });
  // hairs under the microscope: shafts with cuticle scales, a dark broken medulla, natural colour, one in sharp focus and two slightly soft
  const hairPic = (ctx, t, S, w, h) => scopeView(ctx, t, w, h, (ctx, R, t) => {
    const shaft = (P0, P1, P2, P3, W, col, blur) => { const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60, a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, c = 3 * u * u * (1 - u), d = u ** 3; pts.push([a * P0[0] + b * P1[0] + c * P2[0] + d * P3[0], a * P0[1] + b * P1[1] + c * P2[1] + d * P3[1]]); }
      const path = () => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); };
      ctx.save(); if (blur) ctx.filter = `blur(${blur}px)`; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      path(); ctx.strokeStyle = shade(col, -0.45); ctx.lineWidth = W; ctx.stroke(); path(); ctx.strokeStyle = col; ctx.lineWidth = W * 0.78; ctx.stroke();
      path(); ctx.strokeStyle = shade(col, 0.35); ctx.lineWidth = W * 0.2; ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1;
      path(); ctx.setLineDash([14, 6, 22, 9]); ctx.strokeStyle = shade(col, -0.6); ctx.lineWidth = W * 0.16; ctx.stroke(); ctx.setLineDash([]);   // medulla
      for (let i = 1; i < pts.length; i += 1) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;   // cuticle scales
        ctx.beginPath(); ctx.moveTo(x1 + nx * W * 0.39, y1 + ny * W * 0.39); ctx.quadraticCurveTo(x1 + dx * 0.6, y1 + dy * 0.6, x1 - nx * W * 0.39, y1 - ny * W * 0.39); ctx.strokeStyle = 'rgba(40,24,10,.3)'; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.restore(); };
    shaft([-R * 1.1, -R * 0.5], [-R * 0.3, -R * 0.2], [R * 0.2, -R * 0.45], [R * 1.1, -R * 0.1], 22, '#b89060', 2.5);
    shaft([-R * 1.1, R * 0.45], [-R * 0.2, R * 0.6], [R * 0.4, R * 0.15], [R * 1.1, R * 0.4], 18, '#8a6040', 1.5);
    shaft([-R * 0.9, R * 1.1], [-R * 0.4, R * 0.1], [R * 0.1, -R * 0.1], [R * 0.6, -R * 1.1], 34, '#c8a070', 0); });

  // ---------------------------------------------------------------- satellite picture: icy Arctic coast with three cold points
  function satPic(ctx, t, S, w, h) { ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#d8e8f4'], [0.45, '#eef6fc'], [0.55, '#5a7a8a'], [1, '#4a6a54']]); ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.beginPath(); ctx.moveTo(-w / 2, 10); for (let x = -w / 2; x <= w / 2; x += 20) ctx.lineTo(x, 10 + Math.sin(x * 0.05) * 14 + Math.sin(x * 0.13) * 6); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, 0, 0, h / 2, [[0, '#8a9a84'], [1, '#5a6a50']]); ctx.fill();
    const r = rng(2); for (let i = 0; i < 30; i++) { ell(ctx, -w / 2 + r() * w, -h / 2 + r() * h * 0.5, 20 + r() * 50, 6 + r() * 10); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill(); }
    for (const [x, y, k] of [[-120, 50, 0], [10, 70, 1], [140, 46, 2]]) { const p = (t * 1.2 + k * 0.3) % 1; circ(ctx, x, y, 12 + p * 40); ctx.strokeStyle = `rgba(60,160,255,${1 - p})`; ctx.lineWidth = 4; ctx.stroke(); circ(ctx, x, y, 12); ctx.fillStyle = '#3aa0ff'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; for (let x = -w / 2; x < w / 2; x += 60) { ctx.beginPath(); ctx.moveTo(x, -h / 2); ctx.lineTo(x, h / 2); ctx.stroke(); }
    text(ctx, 'OCÉANO ÁRTICO', 0, -h / 2 + 90, { size: 26, color: '#2a4a6a', ow: 0, shadow: 0 }); }

  // ---------------------------------------------------------------- cargo plane (flight scenes)
  function plane(ctx, t, o = {}) { const s = o.s ?? 1; ctx.save(); ctx.scale(s, s); ctx.rotate(Math.sin(t * 1.3) * 0.02);
    // far wing
    ctx.beginPath(); ctx.moveTo(-40, -30); ctx.lineTo(80, -140); ctx.lineTo(140, -140); ctx.lineTo(90, -30); ctx.closePath(); ctx.fillStyle = '#9aa6b8'; ctx.fill();
    // fuselage
    ctx.beginPath(); ctx.moveTo(-420, -10); ctx.bezierCurveTo(-430, -60, -380, -70, -300, -70); ctx.lineTo(300, -70); ctx.bezierCurveTo(400, -70, 440, -40, 450, 0); ctx.bezierCurveTo(440, 30, 400, 40, 300, 40); ctx.lineTo(-300, 40); ctx.bezierCurveTo(-380, 40, -410, 20, -420, -10); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, -70, 0, 40, [[0, '#ffffff'], [0.5, '#e0e6ee'], [1, '#8a96a8']]); ctx.fill();
    ctx.fillStyle = '#2a6ad8'; ctx.fillRect(-300, -6, 600, 10); for (let x = -240; x < 280; x += 44) { rr(ctx, x, -44, 18, 16, 6); ctx.fillStyle = '#2a3a5a'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(400, -44); ctx.quadraticCurveTo(430, -40, 440, -16); ctx.lineTo(400, -20); ctx.closePath(); ctx.fillStyle = '#1a2a4a'; ctx.fill();
    // tail
    ctx.beginPath(); ctx.moveTo(-330, -64); ctx.lineTo(-420, -220); ctx.lineTo(-370, -220); ctx.lineTo(-250, -66); ctx.closePath(); ctx.fillStyle = lin(ctx, -420, -220, -250, -60, [[0, '#2a6ad8'], [1, '#1a4aa8']]); ctx.fill();
    ctx.save(); ctx.translate(-360, -150); M.penguin ? 0 : 0; ctx.restore();
    // near wing + engines
    ctx.beginPath(); ctx.moveTo(-60, 10); ctx.lineTo(120, 170); ctx.lineTo(190, 170); ctx.lineTo(110, 10); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, 10, 0, 170, [[0, '#e8eef6'], [1, '#a8b4c4']]); ctx.fill();
    for (const [x, y] of [[40, 80], [100, 140]]) { rr(ctx, x - 50, y - 18, 110, 36, 18); ctx.fillStyle = lin(ctx, 0, y - 18, 0, y + 18, [[0, '#c8d0dc'], [1, '#5a6474']]); ctx.fill(); circ(ctx, x + 56, y, 16); ctx.fillStyle = '#2a2f3c'; ctx.fill(); }
    ctx.restore(); }
  const Plane = (o = {}) => E({ h: 420 * (o.s ?? 1), in: o.in ?? 'none', sfx: { in: false }, ...o , s: 1}, (ctx, t) => plane(ctx, t, o));

  // ---------------------------------------------------------------- people + elephant
  const Paleo = (o = {}) => E({ h: 640 * (o.s ?? 1), in: o.in ?? 'arrive', character: true, ...o , s: 1}, (ctx, t, me, st, S) => { A2.person(ctx, t, { kind: 'lab', look: { hat: 'explorer', hairStyle: 'long', hair: '#7a4a24', top: '#6a8a4a' }, ...o }, talkOf(S, t, 'paleo')); if (o.name !== false) nameTag(ctx, 'PALEONTÓLOGA', -700 * (o.s ?? 1), clamp(speakingOf(S, t, 'paleo') * 1.6)); });
  const Miner = (o = {}) => E({ h: 620 * (o.s ?? 1), in: o.in ?? 'arrive', character: true, ...o , s: 1}, (ctx, t) => A2.person(ctx, t, { kind: 'worker', ...o }, 0));
  const TalkElephant = (o = {}) => E({ h: 430 * (o.s ?? 1), in: o.in ?? 'arrive', character: true, ...o , s: 1}, (ctx, t, me, st, S) => { const sp = speakingOf(S, t, 'elefante'), tk = talkOf(S, t, 'elefante');
    M.elephant(ctx, t, o, tk);
    if (o.wool) { /* a mammoth-ish fringe for the "primo lejano" joke */ }
    if (o.name !== false) nameTag(ctx, 'ELEFANTE ASIÁTICO', -430 * (o.s ?? 1), clamp(sp * 1.6)); });

  // ---------------------------------------------------------------- "¿HIELO O FUEGO?" board
  function fireIce(ctx, t, o = {}) { const w = 780, h = 300, ans = o.ans;
    slab(ctx, () => rr(ctx, -w / 2, -h / 2, w, h, 30), '#ffffff', { depth: 12, side: '#2647a8', box: [-w / 2, -h / 2, w, h] });
    rr(ctx, -w / 2, -h / 2, w, 70, 30); ctx.save(); ctx.clip(); ctx.fillStyle = lin(ctx, -w / 2, 0, w / 2, 0, [[0, '#3aa0ff'], [1, '#ff6a2a']]); ctx.fillRect(-w / 2, -h / 2, w, 70); ctx.restore(); text(ctx, `¿HIELO O FUEGO? · ${o.n ?? 1}`, 0, -h / 2 + 36, { size: 38, color: '#ffffff', ow: 0, shadow: 0 });
    for (const [x, L, c, ic] of [[-185, 'HIELO', '#2a8ae8', ''], [185, 'FUEGO', '#e8501e', '']]) { const on = ans === L; const lit = on ? clamp(o.lit ?? 1) : 0; const sc = 1 + 0.07 * lit;
      ctx.save(); ctx.translate(x, 50); ctx.scale(sc, sc); slab(ctx, () => rr(ctx, -160, -62, 320, 124, 26), lit > 0.5 ? c : mix('#eef1f8', c, 0.12), { depth: 8, side: shade(c, -0.35), box: [-160, -62, 320, 124] });
      text(ctx, L, 0, 4, { size: 50, color: lit > 0.5 ? '#ffffff' : shade(c, -0.2), ow: 0, shadow: 0 }); ctx.restore(); } }
  const FireIce = (o = {}) => E({ in: 'flip', h: 320, hud: true, z: 85, ...o, onBake: (me, S, T) => { me._ta = o.ansAt !== undefined ? T(o.ansAt) : 1e9; } }, (ctx, t, me) => fireIce(ctx, t, { ...o, ans: t >= me._ta ? o.ans : null, lit: clamp((t - me._ta) / 0.25) }));

  // ---------------------------------------------------------------- title "¿QUIÉN ROBÓ LOS MAMUTS?" (3D letters with frost)
  const Title = (o = {}) => E({ hud: true, z: 88, x: o.x ?? 960, y: o.y ?? 300, h: 260, in: o.in ?? 'slam', ...o }, (ctx, t) => {
    const l1 = '¿QUIÉN ROBÓ', l2 = 'LOS MAMUTS?'; ctx.save(); ctx.rotate(-0.03);
    for (const [s, y, sz, col] of [[l1, -60, 92, '#ffffff'], [l2, 60, 132, '#bfe8ff']]) { for (let d = 10; d > 0; d -= 2) text(ctx, s, d * 0.6, y + d, { size: sz, color: shade('#2a5aa8', -0.2 - d * 0.02), ow: 0, shadow: 0 }); text(ctx, s, 0, y, { size: sz, color: col, ow: 6, shadow: 8 }); }
    ctx.restore(); });

  return { Panel, ThawClock, Note, thermo, Thermo, hairs, HairBag, saw, Saw, chips, sled, Sled, phoneMsg, PhoneMsg, receipt, Receipt, mamIcon, AifaLogo, Vitrine, trapPic, microscope, Microscope, mouse, Mouse, hairPic, cellsPic, scopeView, satPic, plane, Plane, Paleo, Miner, TalkElephant, FireIce, Title };
}
