// art2.mjs — new drawings for "¿Quién robó el cartel de Hollywood?" (all original): the 3D sign letters on the hill,
// the talking H, the coyote, the people (factory, scientist, tourist), the thief's shadow, the hidden clapperboard,
// the evidence (cricket ball, marigold petals, wet shipping label, elephant hair), Asian elephants, the Walk of Fame
// star, the truck, the Florida sign, the Hollywoodland photo, the Bollywood dancers, fireworks.
import { C } from './lib.mjs';
import { createCanvas } from '../engine/node_modules/@napi-rs/canvas/index.js';
import { makeArt3 } from './art3.mjs';

export function makeArt2(K, A) {
  const { rr, circ, ell, poly, stroke, text, slab, rgba, mix, shade, lerp, clamp, ease, TAU, rng } = K;
  const E = A.E, soft = A.soft;
  const talkOf = (S, t, key) => (S?.talkAt ? S.talkAt(t, key) : 0);
  const speakingOf = (S, t, key) => { let sp = 0; if (S?.talkAt) for (let k = 0; k < 8; k++) sp = Math.max(sp, S.talkAt(t - k * 0.08, key) > 0.03 ? 1 - k / 10 : 0); return sp; };
  const nameTag = (ctx, nm, y, a = 1) => { if (a <= 0.02) return; ctx.save(); ctx.globalAlpha *= a; const w = K.measure(ctx, nm, 30) + 34; slab(ctx, () => rr(ctx, -w / 2, y - 22, w, 44, 22), '#ffffff', { depth: 4, box: [-w / 2, y - 22, w, 44] }); text(ctx, nm, 0, y + 1, { size: 30, color: C.navy, ow: 0, shadow: 0 }); ctx.restore(); };

  // ======================================================================= SIGN LETTERS (3D sheet-metal, cached sprites)
  // sprite origin: bottom-centre of the letter face. Letter height LH = 300 px at s = 1.
  const LH = 300, DEP = [16, -12];
  const SPR = new Map();
  const PALS = {
    day: { face0: '#ffffff', face1: '#dfe5ee', side: '#8f9bb0', seam: 'rgba(90,100,120,.22)', pole: '#6a6e78' },
    dawn: { face0: '#fff3e6', face1: '#e9cfc4', side: '#8a7484', seam: 'rgba(110,80,80,.22)', pole: '#5a4e58' },
    night: { face0: '#f2f4ff', face1: '#b8c0dc', side: '#4a5278', seam: 'rgba(40,50,90,.3)', pole: '#2a2e44' },
    sepia: { face0: '#f4e8cc', face1: '#d4bf98', side: '#8a7050', seam: 'rgba(90,60,30,.3)', pole: '#5a4428' },
    new: { face0: '#ffffff', face1: '#ffffff', side: '#9aa6bc', seam: 'rgba(90,100,120,.12)', pole: '#6a6e78' },
  };
  function letterSprite(ch, mode = 'day') {
    const key = ch + '|' + mode; if (SPR.has(key)) return SPR.get(key);
    const P = PALS[mode] || PALS.day; const W = 300, H = 380, c = createCanvas(W, H), g = c.getContext('2d');
    const bx = 130, by = 345; // baseline position inside the sprite
    const glyph = (gg, dx = 0, dy = 0) => { gg.save(); gg.translate(bx + dx, by + dy); gg.scale(0.6, 1.04); gg.font = `${LH * 1.32}px "Nunito-Black"`; gg.textAlign = 'center'; gg.textBaseline = 'alphabetic'; gg.fillText(ch, 0, 0); gg.restore(); };
    // support scaffold behind (poles + diagonal braces)
    g.strokeStyle = P.pole; g.lineWidth = 6; for (const x of [bx - 70, bx - 10, bx + 50]) { g.beginPath(); g.moveTo(x + 34, by - LH + 30 - 20); g.lineTo(x + 34, by + 30); g.stroke(); }
    g.lineWidth = 3.5; for (const x of [bx - 70, bx - 10]) { g.beginPath(); g.moveTo(x + 34, by - 40); g.lineTo(x + 94, by - LH + 60); g.stroke(); }
    // extrusion
    g.fillStyle = P.side; for (let k = 12; k >= 1; k--) glyph(g, DEP[0] * k / 12, DEP[1] * k / 12);
    // face with vertical gradient + panel seams (source-atop on a layer)
    const f = createCanvas(W, H), fg = f.getContext('2d'); fg.fillStyle = '#fff'; glyph(fg);
    fg.globalCompositeOperation = 'source-atop'; const gr = fg.createLinearGradient(0, by - LH, 0, by); gr.addColorStop(0, P.face0); gr.addColorStop(1, P.face1); fg.fillStyle = gr; fg.fillRect(0, 0, W, H);
    fg.strokeStyle = P.seam; fg.lineWidth = 2; for (let x = 20; x < W; x += 26) { fg.beginPath(); fg.moveTo(x, 0); fg.lineTo(x, H); fg.stroke(); }
    const hl = fg.createLinearGradient(0, 0, W, 0); hl.addColorStop(0, 'rgba(255,255,255,.25)'); hl.addColorStop(0.5, 'rgba(255,255,255,0)'); fg.fillStyle = hl; fg.fillRect(0, 0, W, H);
    g.drawImage(f, 0, 0);
    const res = { c, W, H, bx, by }; SPR.set(key, res); return res;
  }
  /** one letter: origin bottom-centre */
  function letter(ctx, ch, o = {}) { const sp = letterSprite(ch, o.mode); const s = o.s ?? 1; ctx.save(); ctx.scale(s, s); if (o.shadow !== false) { ctx.save(); ctx.filter = 'blur(6px)'; ell(ctx, 20, 6, 120, 16); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.restore(); } ctx.drawImage(sp.c, -sp.bx, -sp.by); ctx.restore(); }
  /** the sign on the hill. o: { word, mode, s, missing: Set|[], lift: (i,t)=>[dx,dy,rot], hidden(i,t), glow, bulbs:(i)=>0..1 } origin = centre of the baseline */
  const JIT = [[0, 0.02, 0], [-4, -0.015, 6], [3, 0.01, -4], [-2, -0.02, 8], [5, 0.015, 2], [-3, -0.01, -6], [2, 0.02, 4], [-5, -0.012, 10], [4, 0.01, -2], [0, 0, 0], [3, -0.01, 3], [-2, 0.015, -3], [2, 0, 5]];
  function sign(ctx, t, o = {}) {
    const word = o.word ?? 'HOLLYWOOD', s = o.s ?? 1, n = word.length, gap = (o.gap ?? 236) * s; const x0 = -gap * (n - 1) / 2;
    const miss = new Set(o.missing || []);
    for (let i = 0; i < n; i++) {
      const [jx, jr, jy] = JIT[i % JIT.length]; const x = x0 + i * gap + jx * s, y = (jy + (o.flat ? 0 : (n - 1 - i) * 7 - (n - 1) * 3.5)) * s;
      if (miss.has(i) || (o.hidden && o.hidden(i, t))) { // empty scaffold where the letter was
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = (PALS[o.mode] || PALS.day).pole; ctx.lineWidth = 6; for (const dx of [-36, 24, 84]) { ctx.beginPath(); ctx.moveTo(dx, -LH + 10); ctx.lineTo(dx, 30); ctx.stroke(); } ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-36, -40); ctx.lineTo(24, -LH + 60); ctx.moveTo(24, -40); ctx.lineTo(84, -LH + 60); ctx.stroke(); ctx.restore(); continue; }
      const L = o.lift ? o.lift(i, t) : null; ctx.save(); ctx.translate(x + (L ? L[0] : 0), y + (L ? L[1] : 0)); ctx.rotate(jr + (L ? L[2] : 0));
      const mode = (o.newIdx === i) ? 'new' : o.mode; letter(ctx, word[i], { mode, s, shadow: !L || Math.abs(L[1]) < 4 });
      if (o.bulbs) { const b = o.bulbs(i, t); if (b > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const r = rng(i * 7); for (let k = 0; k < 26; k++) { const bx_ = (r() - 0.5) * 150 * s, by_ = -r() * LH * s; const gg = ctx.createRadialGradient(bx_, by_, 0, bx_, by_, 14 * s); gg.addColorStop(0, `rgba(255,236,170,${0.9 * b})`); gg.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = gg; ctx.fillRect(bx_ - 14 * s, by_ - 14 * s, 28 * s, 28 * s); } const hg = ctx.createRadialGradient(0, -LH * s / 2, 10, 0, -LH * s / 2, 200 * s); hg.addColorStop(0, `rgba(255,220,140,${0.3 * b})`); hg.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = hg; ctx.fillRect(-200 * s, -LH * s / 2 - 200 * s, 400 * s, 400 * s); ctx.restore(); } }
      if (o.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gg = ctx.createRadialGradient(0, -LH * s / 2, 10, 0, -LH * s / 2, 190 * s); gg.addColorStop(0, `rgba(200,215,255,${0.16 * o.glow})`); gg.addColorStop(1, 'rgba(200,215,255,0)'); ctx.fillStyle = gg; ctx.fillRect(-200 * s, -LH * s - 60, 400 * s, LH * s + 120); ctx.restore(); }
      ctx.restore();
    }
  }
  const Sign = (o = {}) => E({ h: LH * (o.s ?? 1) + 40, in: 'none', sfx: { in: false }, qa: false, ...o }, (ctx, t, me, st, S) => sign(ctx, t, { ...o, hidden: o.hidden ? (i, tt) => o.hidden(i, tt, S) : undefined, lift: o.lift ? (i, tt) => o.lift(i, tt, S) : undefined }));

  // ======================================================================= GIANT HOOK (from the sky)
  function hook(ctx, t, o = {}) { // origin = hook tip; cable goes up out of frame
    const sw = Math.sin(t * 1.7) * 0.03; ctx.save(); ctx.rotate(sw);
    ctx.strokeStyle = '#15161c'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-8, -170); ctx.lineTo(-8, -1600); ctx.moveTo(8, -170); ctx.lineTo(8, -1600); ctx.stroke();
    rr(ctx, -46, -230, 92, 80, 10); const bg = ctx.createLinearGradient(-46, 0, 46, 0); bg.addColorStop(0, '#ffe066'); bg.addColorStop(0.5, '#f2b821'); bg.addColorStop(1, '#a87a10'); ctx.fillStyle = bg; ctx.fill(); stroke(ctx, '#2a2008', 4);
    ctx.fillStyle = '#1a1a1a'; for (let i = 0; i < 5; i++) ctx.fillRect(-40 + i * 18, -224, 9, 66);
    ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, -90); ctx.arc(-34, -40, 50, -0.15, Math.PI * 0.95); ctx.lineWidth = 22; ctx.strokeStyle = '#2a2d36'; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = '#6a6e7a'; ctx.stroke();
    ctx.restore(); }
  const Hook = (o = {}) => E({ h: 300, in: 'none', sfx: { in: false }, qa: false, bleed: true, ...o }, (ctx, t) => hook(ctx, t, o));

  // ======================================================================= THE H (talking letter). origin = ground under its centre
  function letterH(ctx, t, o = {}, talk = 0, speaking = 0) {
    const s = o.s ?? 1, ex = o.expr ?? 'sad'; ctx.save();
    const hop = (o.dance ? Math.abs(Math.sin(t * 6)) * 26 : 0) + speaking * Math.abs(Math.sin(t * 7)) * 4;
    ctx.translate(0, -hop); ctx.rotate(o.tilt ?? 0); if (o.dance) ctx.rotate(Math.sin(t * 3) * 0.12);
    letter(ctx, 'H', { mode: o.mode ?? 'dawn', s, shadow: false });
    // face on the crossbar
    const fy = -LH * s * 0.52, fx = 6 * s; const blink = ((t + 0.3) % 3.6) < 0.11 ? 0.12 : 1;
    for (const sx of [-1, 1]) { const x = fx + sx * 44 * s; ell(ctx, x, fy, 24 * s, 30 * s * blink); ctx.fillStyle = '#fff'; ctx.fill(); stroke(ctx, C.ink, 4 * s);
      if (blink > 0.5) { const look = o.look ?? [0, 0]; ell(ctx, x + 4 * s + look[0] * 6 * s, fy + 5 * s + look[1] * 6 * s, 11 * s, 14 * s); ctx.fillStyle = C.ink; ctx.fill(); circ(ctx, x + 1 * s, fy - 2 * s, 4 * s); ctx.fillStyle = '#fff'; ctx.fill(); }
      // brows (offended)
      const by = fy - 44 * s; ctx.beginPath(); const tilt = ex === 'angry' ? 10 : ex === 'sad' ? -8 : ex === 'happy' ? -2 : 4; ctx.moveTo(x - 22 * s, by + sx * tilt * s * 0.5 * (ex === 'sad' ? -1 : 1)); ctx.lineTo(x + 22 * s, by - sx * tilt * s * 0.5 * (ex === 'sad' ? -1 : 1)); stroke(ctx, C.ink, 7 * s);
      // lashes (she is a lady letter)
      ctx.beginPath(); ctx.moveTo(x + sx * 18 * s, fy - 22 * s); ctx.lineTo(x + sx * 30 * s, fy - 34 * s); stroke(ctx, C.ink, 4 * s); }
    const my = fy + 52 * s, a = clamp(talk);
    if (speaking > 0.25 && a > 0.06) { ell(ctx, fx, my, (16 + a * 6) * s, (4 + a * 18) * s); ctx.fillStyle = '#5a1020'; ctx.fill(); stroke(ctx, C.ink, 4 * s); }
    else { ctx.beginPath(); if (ex === 'happy' || ex === 'joy') { ctx.moveTo(fx - 22 * s, my - 4 * s); ctx.quadraticCurveTo(fx, my + 18 * s, fx + 22 * s, my - 4 * s); } else { ctx.moveTo(fx - 20 * s, my + 6 * s); ctx.quadraticCurveTo(fx, my - 8 * s, fx + 20 * s, my + 6 * s); } stroke(ctx, C.ink, 5 * s); }
    if (ex === 'cry') for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(fx + sx * 44 * s, fy + 28 * s); ctx.quadraticCurveTo(fx + sx * 50 * s, fy + 60 * s, fx + sx * 46 * s, fy + (66 + ((t * 0.8) % 1) * 30) * s); stroke(ctx, 'rgba(120,200,255,.9)', 7 * s); }
    if (o.arms) { // crossed arms (thin cartoon arms) when she waits with dignity
      ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-66 * s, -LH * s * 0.42); ctx.quadraticCurveTo(0, -LH * s * 0.3, 70 * s, -LH * s * 0.4); ctx.moveTo(78 * s, -LH * s * 0.42); ctx.quadraticCurveTo(0, -LH * s * 0.28, -60 * s, -LH * s * 0.38); stroke(ctx, C.ink, 9 * s); }
    ctx.restore(); }
  function H(o = {}) { return E({ h: LH * (o.s ?? 1) + 40, in: o.in ?? 'none', sfx: o.sfx ?? { in: false }, character: true, ...o, onBake: (me, S, T) => { me._acts = (o.acts || []).map(a => ({ ...a, t: T(a.t) })).sort((a, b) => a.t - b.t); } }, (ctx, t, me, st, S) => {
    let ex = o.expr ?? 'sad', tilt = o.tilt ?? 0, dance = o.dance, arms = o.arms, eyes = o.eyes ?? true, look = o.look; for (const a of me._acts || []) if (t >= a.t) { ex = a.expr ?? ex; if (a.tilt !== undefined) tilt = a.tilt; if (a.dance !== undefined) dance = a.dance; if (a.arms !== undefined) arms = a.arms; if (a.eyes !== undefined) eyes = a.eyes; if (a.look) look = a.look; }
    const talk = talkOf(S, t, 'letraH'), sp = speakingOf(S, t, 'letraH');
    if (!eyes) { ctx.save(); ctx.rotate(tilt); letter(ctx, 'H', { mode: o.mode ?? 'dawn', s: o.s ?? 1, shadow: false }); ctx.restore(); return; }
    letterH(ctx, t, { ...o, expr: ex, tilt, dance, arms, look }, talk, sp);
    if (o.name !== false) nameTag(ctx, 'LA H', -LH * (o.s ?? 1) - 40, clamp(sp * 1.6)); }); }

  // ======================================================================= COYOTE (sitting / walking). origin = ground
  function coyote(ctx, t, o = {}, talk = 0) {
    const f = o.flip ? -1 : 1, s = o.s ?? 1; ctx.save(); ctx.scale(f * s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const walk = o.walk ? t * 9 : 0; const fur = '#a8865e', furD = '#6e5638', belly = '#e6d2b0', ink = '#2a1c10';
    ctx.save(); ctx.filter = 'blur(5px)'; ell(ctx, 10, 4, 150, 14); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
    // tail (wags)
    const wag = Math.sin(t * (o.wag ?? 6)) * 0.35; ctx.save(); ctx.translate(-90, -70); ctx.rotate(-0.6 + wag); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-60, -10, -120, 30); ctx.quadraticCurveTo(-70, 30, 0, 22); ctx.closePath(); const tg = ctx.createLinearGradient(0, 0, -120, 30); tg.addColorStop(0, fur); tg.addColorStop(1, '#3a2a18'); ctx.fillStyle = tg; ctx.fill(); stroke(ctx, ink, 3); ctx.restore();
    // hind legs + body
    const leg = (x, ph, back) => { const a = Math.sin(walk + ph) * (o.walk ? 0.4 : 0); ctx.save(); ctx.translate(x, -60); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-8, 56); ctx.lineTo(8, 60); ctx.lineTo(10, 0); ctx.closePath(); ctx.fillStyle = back ? furD : fur; ctx.fill(); stroke(ctx, ink, 3); ell(ctx, 2, 60, 13, 6); ctx.fillStyle = '#3a2a18'; ctx.fill(); ctx.restore(); };
    if (o.sit) { // sitting: haunch + front legs straight
      ell(ctx, -40, -50, 70, 52); ctx.fillStyle = fur; ctx.fill(); stroke(ctx, ink, 3); ell(ctx, -60, -10, 42, 12); ctx.fillStyle = furD; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-60, -80); ctx.quadraticCurveTo(-30, -190, 30, -200); ctx.quadraticCurveTo(70, -150, 50, -60); ctx.quadraticCurveTo(10, -30, -60, -80); ctx.closePath(); const bg = ctx.createLinearGradient(-60, -200, 60, -40); bg.addColorStop(0, fur); bg.addColorStop(1, furD); ctx.fillStyle = bg; ctx.fill(); stroke(ctx, ink, 3);
      ctx.beginPath(); ctx.moveTo(10, -170); ctx.quadraticCurveTo(50, -120, 34, -70); ctx.quadraticCurveTo(16, -110, 10, -170); ctx.fillStyle = belly; ctx.fill();
      for (const x of [20, 44]) { ctx.beginPath(); ctx.moveTo(x - 8, -90); ctx.lineTo(x - 6, -2); ctx.lineTo(x + 8, -2); ctx.lineTo(x + 9, -90); ctx.closePath(); ctx.fillStyle = x > 30 ? fur : furD; ctx.fill(); stroke(ctx, ink, 3); ell(ctx, x + 4, -2, 12, 6); ctx.fillStyle = '#3a2a18'; ctx.fill(); }
    } else {
      leg(-70, Math.PI, true); leg(50, 0, true);
      ctx.beginPath(); ctx.moveTo(-100, -100); ctx.quadraticCurveTo(-20, -130, 70, -110); ctx.quadraticCurveTo(90, -70, 60, -55); ctx.quadraticCurveTo(-20, -48, -100, -60); ctx.closePath(); const bg = ctx.createLinearGradient(0, -130, 0, -50); bg.addColorStop(0, fur); bg.addColorStop(1, furD); ctx.fillStyle = bg; ctx.fill(); stroke(ctx, ink, 3);
      leg(-60, 0, false); leg(60, Math.PI, false);
    }
    // head
    const hx = o.sit ? 40 : 90, hy = o.sit ? -210 : -130; ctx.save(); ctx.translate(hx, hy); ctx.rotate(o.sit ? -0.05 : 0.1);
    for (const ex of [-14, 22]) { ctx.beginPath(); ctx.moveTo(ex - 14, -20); ctx.lineTo(ex, -78); ctx.lineTo(ex + 14, -16); ctx.closePath(); ctx.fillStyle = ex > 0 ? fur : furD; ctx.fill(); stroke(ctx, ink, 3); ctx.beginPath(); ctx.moveTo(ex - 6, -24); ctx.lineTo(ex, -60); ctx.lineTo(ex + 6, -22); ctx.closePath(); ctx.fillStyle = '#d8a890'; ctx.fill(); }
    ell(ctx, 4, 0, 46, 40); const hg = ctx.createRadialGradient(-6, -14, 4, 0, 0, 50); hg.addColorStop(0, '#c8a47a'); hg.addColorStop(1, furD); ctx.fillStyle = hg; ctx.fill(); stroke(ctx, ink, 3);
    // snout + jaw (opens with the voice)
    const jaw = clamp(talk) * 16;
    ctx.beginPath(); ctx.moveTo(24, 10); ctx.quadraticCurveTo(70, 14 + jaw * 0.4, 92, 26 + jaw); ctx.quadraticCurveTo(70, 34 + jaw, 26, 32); ctx.closePath(); ctx.fillStyle = '#b08c62'; ctx.fill(); stroke(ctx, ink, 3);
    if (jaw > 2) { ctx.beginPath(); ctx.moveTo(30, 20); ctx.lineTo(88, 24); ctx.lineTo(88, 24 + jaw); ctx.closePath(); ctx.fillStyle = '#5a1020'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.quadraticCurveTo(70, -2, 96, 16); ctx.quadraticCurveTo(70, 22, 28, 18); ctx.closePath(); ctx.fillStyle = '#c8a47a'; ctx.fill(); stroke(ctx, ink, 3);
    ell(ctx, 96, 14, 9, 7); ctx.fillStyle = '#1a1210'; ctx.fill();
    // yellow eyes (tired)
    const blink = ((t + 0.7) % 3.3) < 0.1 ? 0.15 : 1;
    for (const ex of [6, 32]) { ell(ctx, ex, -10, 9, 8 * blink); ctx.fillStyle = '#ffd23f'; ctx.fill(); stroke(ctx, ink, 2.5); if (blink > 0.5) { ell(ctx, ex + 2, -10, 3, 6); ctx.fillStyle = '#1a1210'; ctx.fill(); } ctx.beginPath(); ctx.moveTo(ex - 10, -16); ctx.lineTo(ex + 10, -14); stroke(ctx, furD, 4); ctx.beginPath(); ctx.arc(ex, -2, 9, 0.2, Math.PI - 0.2); stroke(ctx, 'rgba(60,40,30,.6)', 2); }
    ctx.restore(); ctx.restore(); }
  function Coyote(o = {}) { return E({ h: 300, in: o.in ?? 'arrive', character: true, ...o, onBake: o.go !== undefined ? (me, S, T) => { me._go = T(o.go); } : undefined }, (ctx, t, me, st, S) => {
    if (me._go !== undefined && t > me._go) { const g = t - me._go, turn = clamp(g / 0.35), d = (o.flip ? -1 : 1) * (1 - 2 * turn * turn * (3 - 2 * turn)) * (o.flip ? 1 : -1);
      const sx = o.flip ? -Math.cos(Math.PI * turn * turn * (3 - 2 * turn)) : 1; ctx.save(); ctx.scale(Math.sign(sx || 1) * Math.max(0.18, Math.abs(sx)), 1); coyote(ctx, t, { ...o, flip: false, stand: clamp(g / 0.4), walk: g > 0.3 ? (g - 0.3) * 10 : false }, 0); ctx.restore(); return; }
    coyote(ctx, t, o, talkOf(S, t, 'coyote')); if (o.name !== false) nameTag(ctx, 'COYOTE', -380 * (o.s ?? 1), clamp(speakingOf(S, t, 'coyote') * 1.6)); }); }

  // ======================================================================= PEOPLE (factory boss, scientist, tourist). origin = feet
  function person(ctx, t, o = {}, talk = 0) {
    const s = o.s ?? 1, f = o.flip ? -1 : 1; ctx.save(); ctx.scale(f * s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const skin = o.skin ?? '#e8b48a', skinD = shade(skin, -0.25), ink = '#241812', top = o.top ?? '#3a6ad8', bottom = o.bottom ?? '#2a3550';
    const bob = Math.sin(t * 2.1) * 2;
    ctx.save(); ctx.filter = 'blur(5px)'; ell(ctx, 0, 4, 80, 12); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
    // legs
    for (const x of [-22, 22]) { if (o.kind === 'tourist') { ctx.fillStyle = bottom; rr(ctx, x - 20, -190, 40, 90, 10); ctx.fill(); stroke(ctx, ink, 3); ctx.fillStyle = skin; rr(ctx, x - 12, -104, 24, 96, 10); ctx.fill(); stroke(ctx, ink, 3); }
      else { ctx.fillStyle = bottom; rr(ctx, x - 18, -190, 36, 182, 12); ctx.fill(); stroke(ctx, ink, 3); }
      ell(ctx, x + 8, -6, 26, 11); ctx.fillStyle = o.kind === 'tourist' ? '#8a5a3a' : '#1e1e22'; ctx.fill(); stroke(ctx, ink, 2.5); }
    ctx.translate(0, bob);
    // torso
    ctx.beginPath(); ctx.moveTo(-58, -190); ctx.quadraticCurveTo(-66, -300, -48, -360); ctx.quadraticCurveTo(0, -378, 48, -360); ctx.quadraticCurveTo(66, -300, 58, -190); ctx.closePath();
    const tg = ctx.createLinearGradient(-60, 0, 60, 0); tg.addColorStop(0, shade(top, 0.1)); tg.addColorStop(1, shade(top, -0.22)); ctx.fillStyle = tg; ctx.fill(); stroke(ctx, ink, 3.5);
    if (o.kind === 'lab') { ctx.beginPath(); ctx.moveTo(-60, -186); ctx.quadraticCurveTo(-70, -300, -50, -362); ctx.lineTo(-14, -364); ctx.lineTo(-6, -186); ctx.closePath(); ctx.moveTo(60, -186); ctx.quadraticCurveTo(70, -300, 50, -362); ctx.lineTo(14, -364); ctx.lineTo(6, -186); ctx.closePath(); ctx.fillStyle = '#f6f8fb'; ctx.fill(); stroke(ctx, '#8a96a8', 2.5); rr(ctx, 20, -320, 26, 34, 4); ctx.fillStyle = '#e8eef6'; ctx.fill(); stroke(ctx, '#8a96a8', 2); ctx.fillStyle = '#2a6ad8'; ctx.fillRect(28, -330, 4, 20); }
    if (o.kind === 'worker') { ctx.fillStyle = '#ffd400'; ctx.fillRect(-56, -300, 112, 22); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(-56, -270, 112, 8); ctx.fillRect(-56, -240, 112, 8); }
    if (o.kind === 'tourist') { const r = rng(3); for (let i = 0; i < 16; i++) { ctx.save(); ctx.translate(-44 + r() * 88, -350 + r() * 150); ctx.rotate(r() * 6); ctx.fillStyle = r() < 0.5 ? '#ff7aa0' : '#ffe14a'; for (let k = 0; k < 5; k++) { ctx.rotate(TAU / 5); ell(ctx, 0, 7, 4, 8); ctx.fill(); } ctx.restore(); } }
    // arms (one gestures while talking)
    const gest = talk > 0.05 ? Math.sin(t * 5) * 0.25 : 0;
    const arm = (sx, a) => { ctx.save(); ctx.translate(sx * 54, -350); ctx.rotate(sx * 0.18 + a); ctx.fillStyle = o.kind === 'tourist' ? skin : top; rr(ctx, -13, 0, 26, 92, 12); ctx.fill(); stroke(ctx, ink, 3); ctx.translate(0, 92); ctx.rotate(-sx * 0.35 + a * 1.2); ctx.fillStyle = o.kind === 'lab' || o.kind === 'worker' ? (o.kind === 'lab' ? '#f6f8fb' : top) : skin; rr(ctx, -12, -4, 24, 78, 11); ctx.fill(); stroke(ctx, ink, 3); circ(ctx, 0, 80, 14); ctx.fillStyle = skin; ctx.fill(); stroke(ctx, ink, 2.5);
      if (sx > 0 && o.prop === 'icecream') { ctx.save(); ctx.translate(0, 72); ctx.rotate(-0.3); poly(ctx, [[-12, -6], [12, -6], [0, 34]]); ctx.fillStyle = '#d8a060'; ctx.fill(); stroke(ctx, ink, 2); circ(ctx, 0, -16, 16); ctx.fillStyle = '#ffb8d0'; ctx.fill(); stroke(ctx, ink, 2); ctx.restore(); }
      if (sx > 0 && o.prop === 'phone') { ctx.save(); ctx.translate(-4, 60); rr(ctx, -10, -30, 20, 44, 5); ctx.fillStyle = '#1a1c24'; ctx.fill(); ctx.restore(); }
      ctx.restore(); };
    if (o.prop === 'phone') { arm(-1, 0); ctx.save(); ctx.translate(54, -350); ctx.rotate(-2.4); ctx.fillStyle = top; rr(ctx, -13, 0, 26, 80, 12); ctx.fill(); stroke(ctx, ink, 3); ctx.restore(); }
    else { arm(-1, -gest * 0.4); arm(1, gest); }
    // neck + head
    rr(ctx, -16, -392, 32, 34, 10); ctx.fillStyle = skinD; ctx.fill();
    const HY = -440; ell(ctx, 0, HY, 50, 56); const hg = ctx.createRadialGradient(-14, HY - 18, 6, 0, HY, 60); hg.addColorStop(0, shade(skin, 0.12)); hg.addColorStop(1, skinD); ctx.fillStyle = hg; ctx.fill(); stroke(ctx, ink, 3.5);
    // hair
    if (o.hair) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.ellipse(0, HY - 22, 54, 40, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); if (o.bun) { circ(ctx, -18, HY - 62, 22); ctx.fill(); } if (o.long) { rr(ctx, -56, HY - 30, 22, 90, 10); ctx.fill(); rr(ctx, 34, HY - 30, 22, 90, 10); ctx.fill(); } }
    // eyes, brows, nose, mouth
    const blink = ((t + (o.seed ?? 0)) % 3.7) < 0.1 ? 0.15 : 1;
    for (const ex of [-18, 18]) { ell(ctx, ex, HY - 4, 6, 8 * blink); ctx.fillStyle = '#1a1410'; ctx.fill(); ctx.beginPath(); ctx.moveTo(ex - 10, HY - 20); ctx.lineTo(ex + 10, HY - 22); stroke(ctx, o.hair ?? '#3a2a1a', 4); }
    if (o.glasses) { ctx.lineWidth = 3.5; ctx.strokeStyle = '#2a2a3a'; for (const ex of [-18, 18]) { rr(ctx, ex - 15, HY - 16, 30, 24, 8); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-3, HY - 6); ctx.lineTo(3, HY - 6); ctx.stroke(); ctx.fillStyle = 'rgba(190,230,255,.25)'; for (const ex of [-18, 18]) { rr(ctx, ex - 15, HY - 16, 30, 24, 8); ctx.fill(); } }
    ctx.beginPath(); ctx.moveTo(2, HY + 2); ctx.quadraticCurveTo(10, HY + 14, 2, HY + 18); stroke(ctx, skinD, 3);
    const a = clamp(talk); if (a > 0.06) { ell(ctx, 0, HY + 30, 11, 3 + a * 11); ctx.fillStyle = '#5a1020'; ctx.fill(); stroke(ctx, ink, 2.5); } else { ctx.beginPath(); ctx.moveTo(-12, HY + 28); ctx.quadraticCurveTo(0, HY + 36, 12, HY + 28); stroke(ctx, ink, 3); }
    if (o.moustache) { ctx.beginPath(); ctx.moveTo(-18, HY + 22); ctx.quadraticCurveTo(0, HY + 12, 18, HY + 22); ctx.quadraticCurveTo(0, HY + 28, -18, HY + 22); ctx.fillStyle = '#e8e8e8'; ctx.fill(); stroke(ctx, '#888', 1.5); }
    // hats
    if (o.hat === 'hardhat') { ctx.beginPath(); ctx.ellipse(0, HY - 30, 58, 44, 0, Math.PI, 0); ctx.closePath(); const g = ctx.createLinearGradient(0, HY - 76, 0, HY - 30); g.addColorStop(0, '#ffe066'); g.addColorStop(1, '#e0a800'); ctx.fillStyle = g; ctx.fill(); stroke(ctx, ink, 3); rr(ctx, -66, HY - 34, 132, 12, 6); ctx.fillStyle = '#e8b000'; ctx.fill(); stroke(ctx, ink, 2.5); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(-6, HY - 72, 12, 38); }
    if (o.hat === 'sunhat') { ell(ctx, 0, HY - 36, 80, 16); ctx.fillStyle = '#efe2b8'; ctx.fill(); stroke(ctx, ink, 3); ctx.beginPath(); ctx.ellipse(0, HY - 40, 46, 34, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); stroke(ctx, ink, 3); ctx.fillStyle = '#2a6ad8'; ctx.fillRect(-46, HY - 50, 92, 10); }
    ctx.restore(); }
  function Person(key, label, o = {}) { return E({ h: 620 * (o.s ?? 1), in: o.in ?? 'arrive', character: true, ...o }, (ctx, t, me, st, S) => { person(ctx, t, o, talkOf(S, t, key)); if (o.name !== false) nameTag(ctx, label, -650 * (o.s ?? 1), clamp(speakingOf(S, t, key) * 1.6)); }); }
  const Fabrica = (o = {}) => Person('fabrica', 'FÁBRICA', { kind: 'worker', ...o });
  const Cientifica = (o = {}) => Person('cientifica', 'CIENTÍFICA', { kind: 'lab', ...o });
  const Turista = (o = {}) => Person('turista', 'TURISTA', { kind: 'tourist', prop: 'icecream', snow: true, ...o });

  // ======================================================================= THE THIEF (shadow on the phone / in the night). origin = feet
  function thief(ctx, t, o = {}, talk = 0) { const s = o.s ?? 1, rev = clamp(o.reveal ?? 0);
    if (rev < 1) { ctx.save(); ctx.globalAlpha *= 1 - rev; A3.thief(ctx, t, { s, glasses: true, scarf: true }, talk); ctx.restore(); }
    if (rev > 0) { ctx.save(); ctx.scale(s, s); ctx.globalAlpha *= rev; ctx.translate(0, -230); A.ball(ctx, t, 'IND', { r: 150, expr: 'smug' }, talk); ctx.restore(); } }
  const Thief = (o = {}) => E({ h: 470 * (o.s ?? 1), in: o.in ?? 'fade', character: true, ...o }, (ctx, t, me, st, S) => thief(ctx, t, { ...o, reveal: typeof o.reveal === 'function' ? o.reveal(t) : o.reveal }, talkOf(S, t, 'ladron')));

  // ======================================================================= CLAQUETA (hidden clapperboard). origin = bottom
  function clap(ctx, t, o = {}) { const s = o.size ?? 0.8; ctx.save(); ctx.scale(s, s);
    const open = 0.35 * Math.max(0, Math.sin(t * 6)) ** 6; ctx.save(); ctx.filter = 'blur(2px)'; ell(ctx, 0, 0, 40, 5); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
    rr(ctx, -36, -56, 72, 54, 4); ctx.fillStyle = '#1e1f26'; ctx.fill(); stroke(ctx, '#0a0a0e', 2); ctx.fillStyle = '#e8e8ee'; ctx.fillRect(-30, -46, 60, 3); ctx.fillRect(-30, -32, 60, 3); ctx.fillRect(-30, -18, 60, 3);
    ctx.save(); ctx.translate(-36, -58); ctx.rotate(-open); rr(ctx, 0, -14, 74, 14, 3); ctx.fillStyle = '#1e1f26'; ctx.fill(); ctx.save(); rr(ctx, 0, -14, 74, 14, 3); ctx.clip(); ctx.fillStyle = '#f4f4f8'; for (let x = -10; x < 90; x += 18) { ctx.beginPath(); ctx.moveTo(x, -14); ctx.lineTo(x + 9, -14); ctx.lineTo(x + 2, 0); ctx.lineTo(x - 7, 0); ctx.closePath(); ctx.fill(); } ctx.restore(); ctx.restore();
    rr(ctx, -36, -60, 72, 4, 2); ctx.fillStyle = '#f4f4f8'; ctx.fill(); ctx.restore(); }
  function Claqueta(o = {}) {
    return E({ h: 70, in: 'none', sfx: { in: false }, z: o.z ?? 6, qa: false, ...o, onBake: (me, S, T) => { me._t0 = T(o.at ?? 0); me._t1 = T(o.until ?? 'end'); } }, (ctx, t, me) => {
      const u0 = (t - me._t0) / 0.3, u1 = (me._t1 - t) / 0.3; const k = clamp(Math.min(u0, u1)); if (k <= 0) return;
      ctx.save(); if (o.clip !== false) { ctx.beginPath(); ctx.rect(-70, -150, 140, 150 + (o.clipY ?? 0)); ctx.clip(); }
      ctx.translate(0, (1 - ease.out(k)) * 60 * (o.size ?? 0.8)); ctx.rotate(Math.sin(t * 4) * 0.06 + (o.rot ?? 0)); clap(ctx, t, o); ctx.restore(); });
  }

  // ======================================================================= EVIDENCE
  function cricketBall(ctx, t, o = {}) { const R = o.r ?? 60; const spin = o.spin ? t * 1.4 : 0;
    soft(ctx, () => { circ(ctx, 0, 0, R); ctx.fillStyle = '#8a1018'; ctx.fill(); }, 18, 8, 0.4);
    const g = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.08, 0, 0, R * 1.05); g.addColorStop(0, '#ff6a6a'); g.addColorStop(0.45, '#c41a24'); g.addColorStop(1, '#5a0810'); circ(ctx, 0, 0, R); ctx.fillStyle = g; ctx.fill();
    ctx.save(); circ(ctx, 0, 0, R); ctx.clip(); const sx = Math.cos(spin) * R * 0.18; // seam: two rows of stitches around the middle
    ctx.beginPath(); ctx.ellipse(sx, 0, R * 0.22, R * 1.02, 0, 0, TAU); stroke(ctx, '#f2ece0', R * 0.06);
    for (let k = -9; k <= 9; k++) { const y = k * R * 0.1; const w = Math.sqrt(Math.max(0, 1 - (y / R) ** 2)) * R * 0.22; for (const s_ of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx + s_ * (w + R * 0.02), y - R * 0.03); ctx.lineTo(sx + s_ * (w + R * 0.1), y + R * 0.03); stroke(ctx, '#f6f0e6', R * 0.03); } }
    ctx.restore(); circ(ctx, 0, 0, R); stroke(ctx, C.ink, R * 0.05); }
  function petals(ctx, t, o = {}) { const r = rng(o.seed ?? 3), n = o.n ?? 14, R = o.r ?? 90;
    for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.55; ctx.save(); ctx.translate(x, y + Math.sin(t * 2 + i) * (o.float ? 4 : 0)); ctx.rotate(r() * TAU);
      const sz = 14 + r() * 10; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sz, -sz * 0.6, sz * 1.4, 0); ctx.quadraticCurveTo(sz, sz * 0.6, 0, 0); const g = ctx.createLinearGradient(0, 0, sz * 1.4, 0); g.addColorStop(0, '#ff7a00'); g.addColorStop(1, '#ffb52a'); ctx.fillStyle = g; ctx.fill(); stroke(ctx, 'rgba(140,60,0,.6)', 1.5);
      ctx.beginPath(); ctx.moveTo(sz * 1.35, -3); for (let k = 0; k < 4; k++) ctx.lineTo(sz * 1.45 + (k % 2) * 4, -3 + k * 2); stroke(ctx, '#ffcf6a', 1); ctx.restore(); } }
  function marigold(ctx, t, o = {}) { const R = o.r ?? 50; for (let ring = 3; ring >= 0; ring--) { const n = 10 + ring * 5, rr_ = R * (0.3 + ring * 0.23); for (let k = 0; k < n; k++) { const a = k / n * TAU + ring * 0.3; ctx.save(); ctx.translate(Math.cos(a) * rr_ * 0.6, Math.sin(a) * rr_ * 0.6); ctx.rotate(a); ell(ctx, 0, 0, R * 0.22, R * 0.12); ctx.fillStyle = ring % 2 ? '#ff8a00' : '#ffa51e'; ctx.fill(); stroke(ctx, 'rgba(150,60,0,.5)', 1.2); ctx.restore(); } } circ(ctx, 0, 0, R * 0.2); ctx.fillStyle = '#e06a00'; ctx.fill(); }
  /** shipping label. o.wet 0..1 (ink runs), o.uv 0..1 (blue light reveals the first letters), o.letters how many of 'MUM' are revealed (0..3) */
  function label(ctx, t, o = {}) { const w = 460, h = 280; ctx.save(); ctx.rotate(o.rot ?? -0.05);
    ctx.beginPath(); ctx.moveTo(-w / 2 + 40, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2 + 40, h / 2); ctx.lineTo(-w / 2, h / 4); ctx.lineTo(-w / 2, -h / 4); ctx.closePath();
    soft(ctx, () => { ctx.fillStyle = '#e8d8b0'; ctx.fill(); }, 22, 10); const uv = clamp(o.uv ?? 0); const pg = ctx.createLinearGradient(0, -h / 2, 0, h / 2); pg.addColorStop(0, mix('#efdfb8', '#3a2a9a', uv * 0.85)); pg.addColorStop(1, mix('#d8c294', '#22186a', uv * 0.85)); ctx.fillStyle = pg; ctx.fill(); stroke(ctx, rgba('#6a5030', 0.7), 3);
    circ(ctx, -w / 2 + 40, 0, 16); ctx.fillStyle = '#4a3a2a'; ctx.fill(); ctx.beginPath(); ctx.moveTo(-w / 2 + 40, 0); ctx.quadraticCurveTo(-w / 2 - 40, -40, -w / 2 - 80, 30); stroke(ctx, '#8a6a3a', 4);
    ctx.save(); ctx.font = '26px Menlo'; ctx.fillStyle = rgba('#3a2a1a', 0.75 * (1 - uv * 0.5)); ctx.textAlign = 'left'; ctx.fillText('ENVÍO · URGENTE', -w / 2 + 70, -h / 2 + 46); ctx.fillText('1 × LETRA "B" · 14 m', -w / 2 + 70, -h / 2 + 82); ctx.restore();
    // wet stain: blurry blots over the first part of the address
    const wet = o.wet ?? 1; if (wet > 0) { ctx.save(); ctx.globalAlpha *= wet * (1 - uv * 0.6); ctx.filter = 'blur(10px)'; for (const [x, y, r_] of [[-90, 50, 70], [-10, 60, 60], [-140, 30, 50], [40, 30, 40]]) { circ(ctx, x, y, r_); ctx.fillStyle = 'rgba(70,90,140,.55)'; ctx.fill(); } ctx.restore(); }
    // address line: "MUM" (hidden unless UV) + "BAI"
    ctx.save(); ctx.font = '84px "Nunito-Black"'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const y = 72, x0 = -w / 2 + 74;
    const n = o.letters ?? 0; const MUM = 'MUM'; let x = x0; for (let i = 0; i < 3; i++) { const ch = MUM[i]; const cw = ctx.measureText(ch).width; if (i < n) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = 'rgba(120,200,255,.95)'; ctx.shadowBlur = 24; ctx.fillStyle = '#9fe4ff'; ctx.fillText(ch, x, y); ctx.restore(); } else { ctx.save(); ctx.filter = 'blur(7px)'; ctx.fillStyle = rgba('#28305a', 0.5); ctx.fillText(ch, x, y); ctx.restore(); } x += cw; }
    ctx.fillStyle = uv > 0.3 ? '#e8f4ff' : '#1d2a6a'; ctx.fillText('BAI', x, y); ctx.restore();
    if (o.claqueta) { ctx.save(); ctx.translate(w / 2 - 50, h / 2 - 16); clap(ctx, t, { size: 0.45 }); ctx.restore(); }
    ctx.restore(); }
  function hair(ctx, t, o = {}) { const r = rng(o.seed ?? 4); const n = o.n ?? 9; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x0 = (r() - 0.5) * 220, y0 = (r() - 0.5) * 80, L = 140 + r() * 120, a = (r() - 0.5) * 0.8; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(x0 + L * 0.3, y0 - 30 + r() * 60, x0 + L * 0.6, y0 + r() * 50 - 25, x0 + Math.cos(a) * L, y0 + Math.sin(a) * L); stroke(ctx, '#4a4650', 6); stroke(ctx, '#8a8690', 2.5); } }

  // ======================================================================= ASIAN ELEPHANT (side view). origin = feet. o.dance, o.african (big ears), o.trunkUp
  function elephant(ctx, t, o = {}) { const s = o.s ?? 1, f = o.flip ? -1 : 1; ctx.save(); ctx.scale(f * s, s); ctx.lineJoin = 'round';
    const col = o.african ? '#8a8a92' : '#7c7a86', colD = shade(col, -0.3), ink = '#2a2830'; const d = o.dance ? Math.sin(t * 6) : 0; const bob = o.dance ? Math.abs(d) * 10 : Math.sin(t * 1.5) * 2;
    ctx.save(); ctx.filter = 'blur(6px)'; ell(ctx, 0, 4, 200, 18); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.restore();
    const leg = (x, ph, back) => { const a = o.dance ? Math.sin(t * 6 + ph) * 0.18 : 0; ctx.save(); ctx.translate(x, -120); ctx.rotate(a); rr(ctx, -26, 0, 52, 124, 18); ctx.fillStyle = back ? colD : col; ctx.fill(); stroke(ctx, ink, 3); for (let k = 0; k < 3; k++) { ell(ctx, -14 + k * 14, 118, 8, 5); ctx.fillStyle = '#e8e2d8'; ctx.fill(); } ctx.restore(); };
    leg(-110, 1, true); leg(80, 2.5, true);
    ctx.translate(0, -bob);
    // body (Asian: arched back, two domes on the head)
    ctx.beginPath(); ctx.moveTo(-170, -130); ctx.quadraticCurveTo(-190, -300, -40, -320); ctx.quadraticCurveTo(80, -330, 140, -260); ctx.quadraticCurveTo(170, -180, 140, -120); ctx.quadraticCurveTo(-10, -90, -170, -130); ctx.closePath();
    const bg = ctx.createLinearGradient(0, -330, 0, -100); bg.addColorStop(0, shade(col, 0.15)); bg.addColorStop(1, colD); ctx.fillStyle = bg; ctx.fill(); stroke(ctx, ink, 3.5);
    ctx.strokeStyle = 'rgba(40,36,48,.18)'; ctx.lineWidth = 2; for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.moveTo(-150 + k * 34, -150); ctx.quadraticCurveTo(-140 + k * 34, -200, -150 + k * 34, -260); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-170, -200); ctx.quadraticCurveTo(-210, -190 + Math.sin(t * 3) * 8, -205, -140); stroke(ctx, ink, 4);   // tail
    // head
    ctx.save(); ctx.translate(150, -250); ctx.rotate(o.dance ? d * 0.08 : 0);
    ctx.beginPath(); ctx.ellipse(10, -10, 76, 82, 0, 0, TAU); const hg = ctx.createRadialGradient(-10, -40, 10, 10, -10, 90); hg.addColorStop(0, shade(col, 0.2)); hg.addColorStop(1, colD); ctx.fillStyle = hg; ctx.fill(); stroke(ctx, ink, 3.5);
    if (!o.african) for (const dx of [-14, 30]) { ctx.beginPath(); ctx.ellipse(dx, -78, 30, 22, 0, Math.PI, 0); ctx.fillStyle = shade(col, 0.12); ctx.fill(); }
    // ear: Asian small and rounded ("India-shaped"), African huge
    ctx.beginPath(); if (o.african) { ctx.moveTo(-40, -70); ctx.bezierCurveTo(-170, -130, -190, 60, -60, 70); ctx.quadraticCurveTo(-30, 20, -40, -70); } else { ctx.moveTo(-36, -50); ctx.bezierCurveTo(-110, -70, -120, 20, -70, 60); ctx.lineTo(-52, 92); ctx.quadraticCurveTo(-30, 30, -36, -50); }
    const eg = ctx.createLinearGradient(-140, 0, -30, 0); eg.addColorStop(0, colD); eg.addColorStop(1, shade(col, 0.05)); ctx.fillStyle = eg; ctx.fill(); stroke(ctx, ink, 3);
    if (o.garland) { for (let k = 0; k < 9; k++) { circ(ctx, -40 + k * 11, 60 + Math.sin(k / 8 * Math.PI) * 26, 9); ctx.fillStyle = k % 2 ? '#ff8a00' : '#ffc400'; ctx.fill(); } }
    // eye + tusk + trunk
    ell(ctx, 40, -20, 8, 10); ctx.fillStyle = '#1a1820'; ctx.fill(); circ(ctx, 42, -24, 3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); ctx.arc(40, -22, 16, Math.PI * 1.1, Math.PI * 1.7); stroke(ctx, ink, 3);
    if (o.tusk !== false) { ctx.beginPath(); ctx.moveTo(56, 40); ctx.quadraticCurveTo(96, 60, 108, 40); ctx.quadraticCurveTo(90, 50, 60, 30); ctx.closePath(); ctx.fillStyle = '#f6efe0'; ctx.fill(); stroke(ctx, ink, 2.5); }
    const up = o.trunkUp ? 1 : o.dance ? (d * 0.5 + 0.5) : 0.15 + 0.1 * Math.sin(t * 1.3);
    ctx.beginPath(); ctx.moveTo(60, 10); ctx.bezierCurveTo(120, 30 - up * 60, 110 + up * 40, 140 - up * 200, 90 + up * 80, 200 - up * 300); ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.strokeStyle = ink; ctx.stroke(); ctx.lineWidth = 28; ctx.strokeStyle = col; ctx.stroke();
    if (o.claqueta) { ctx.save(); ctx.translate(90 + up * 80, 200 - up * 300 + 16); clap(ctx, t, { size: 0.5 }); ctx.restore(); }
    if (o.rider) { ctx.save(); ctx.translate(-120, -120); A.ball(ctx, t, o.rider, { r: 60, expr: 'happy' }); ctx.restore(); }
    ctx.restore();
    ctx.translate(0, bob); leg(-70, 0, false); leg(110, 1.5, false); ctx.restore(); }
  const Elephant = (o = {}) => E({ h: 380 * (o.s ?? 1), in: o.in ?? 'arrive', character: true, ...o }, (ctx, t) => elephant(ctx, t, o));

  // ======================================================================= WALK OF FAME STAR (pavement square). o.text, o.ps (PD line 0..1)
  function walkStar(ctx, t, o = {}) { const w = o.w ?? 520, h = w * 0.62; ctx.save();
    ctx.save(); ctx.transform(1, 0, -0.18, 1, 0, 0); rr(ctx, -w / 2, -h / 2, w, h, 6); const pg = ctx.createLinearGradient(0, -h / 2, 0, h / 2); pg.addColorStop(0, '#2c2830'); pg.addColorStop(1, '#18161c'); ctx.fillStyle = pg; ctx.fill(); stroke(ctx, '#0a080c', 3);
    const r = rng(5); for (let i = 0; i < 160; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.2)'; ctx.fillRect((r() - 0.5) * w, (r() - 0.5) * h, 3, 3); }
    ctx.save(); ctx.scale(1, 0.62); ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr_ = k % 2 ? w * 0.13 : w * 0.34, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_ - 10); } ctx.closePath(); const sg = ctx.createRadialGradient(-30, -60, 10, 0, 0, w * 0.4); sg.addColorStop(0, '#ffb8c8'); sg.addColorStop(1, '#d86a88'); ctx.fillStyle = sg; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = '#d8a84a'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff2c0'; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.font = `${Math.round(w * 0.07)}px "Nunito-Black"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#d8a84a'; ctx.strokeStyle = '#5a3a10'; ctx.lineWidth = 3; ctx.strokeText(o.text ?? 'EL LADRÓN', 0, -h * 0.07); ctx.fillText(o.text ?? 'EL LADRÓN', 0, -h * 0.07);
    circ(ctx, 0, h * 0.14, w * 0.06); ctx.lineWidth = 4; ctx.strokeStyle = '#d8a84a'; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-w * 0.035, h * 0.12); ctx.lineTo(w * 0.04, h * 0.12); ctx.moveTo(-w * 0.03, h * 0.16); ctx.lineTo(w * 0.035, h * 0.16); ctx.stroke(); // movie camera emblem (simplified disc)
    const ps = clamp(o.ps ?? 0); if (ps > 0) { ctx.globalAlpha *= ps; ctx.font = `${Math.round(w * 0.04)}px "Nunito-Black"`; ctx.fillStyle = '#e8c87a'; ctx.fillText('PD: NO ME BUSQUES AQUÍ', 0, h * 0.36); }
    if (o.fresh) { ctx.globalAlpha = 0.3; ctx.fillStyle = '#9a8a7a'; ctx.fillRect(-w / 2, -h / 2, 10, h); ctx.fillRect(w / 2 - 10, -h / 2, 10, h); }
    ctx.restore(); ctx.restore(); ctx.restore(); }
  const WalkStar = (o = {}) => E({ h: (o.w ?? 520) * 0.7, in: o.in ?? 'unfold', ...o }, (ctx, t) => walkStar(ctx, t, { ...o, ps: typeof o.ps === 'function' ? o.ps(t) : o.ps }));

  // ======================================================================= TRUCK with the letters (side view). origin = ground, front at +x
  function truck(ctx, t, o = {}) { const L = o.len ?? 900, dark = o.night; ctx.save(); ctx.filter = 'blur(6px)'; ell(ctx, -L / 2 + 100, 6, L * 0.6, 16); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill(); ctx.restore();
    const wheel = x => { circ(ctx, x, -34, 34); ctx.fillStyle = '#16161a'; ctx.fill(); circ(ctx, x, -34, 16); ctx.fillStyle = '#8a8e98'; ctx.fill(); ctx.save(); ctx.translate(x, -34); ctx.rotate(o.roll ? t * 8 : 0); for (let k = 0; k < 5; k++) { ctx.rotate(TAU / 5); ctx.fillStyle = '#4a4e58'; ctx.fillRect(-2, 4, 4, 10); } ctx.restore(); };
    // trailer (flatbed) + letters lying
    rr(ctx, -L + 60, -96, L - 210, 26, 4); ctx.fillStyle = dark ? '#2a2c34' : '#5a5e6a'; ctx.fill(); stroke(ctx, '#121318', 3);
    if (o.cargo !== false) { const W_ = 'OLLYWOOD'; ctx.save(); ctx.translate(-L + 120, -96); for (let i = 0; i < W_.length; i++) { ctx.save(); ctx.translate(i * (L - 300) / 8 + 30, 0); ctx.rotate(-0.05 + (i % 3) * 0.04); letter(ctx, W_[i], { mode: dark ? 'night' : 'day', s: 0.34, shadow: false }); ctx.restore(); } ctx.restore(); }
    if (o.empty) { /* nothing */ }
    for (const x of [-L + 110, -L + 190, -360, -290]) wheel(x);
    // cab
    rr(ctx, -150, -260, 170, 190, 18); const cg = ctx.createLinearGradient(-150, 0, 20, 0); cg.addColorStop(0, dark ? '#2a2e40' : '#3a4a6a'); cg.addColorStop(1, dark ? '#141826' : '#1e2a44'); ctx.fillStyle = cg; ctx.fill(); stroke(ctx, '#0c0e16', 3);
    rr(ctx, -40, -240, 50, 70, 8); ctx.fillStyle = dark ? '#1a2438' : '#9ac4ea'; ctx.fill(); rr(ctx, 20, -150, 30, 80, 6); ctx.fillStyle = '#20242e'; ctx.fill(); rr(ctx, 40, -120, 20, 20, 4); ctx.fillStyle = dark ? '#ffe9b0' : '#f2f2f2'; ctx.fill();
    if (dark) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(60, 0, 520, 0); g.addColorStop(0, 'rgba(255,240,190,.4)'); g.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(60, -120); ctx.lineTo(520, -200); ctx.lineTo(520, -20); ctx.closePath(); ctx.fill(); ctx.restore(); }
    wheel(-70); ctx.restore(); }
  const Truck = (o = {}) => E({ h: 300, in: 'none', sfx: { in: false }, ...o }, (ctx, t) => truck(ctx, t, o));

  // ======================================================================= SMALL FLORIDA WELCOME SIGN (wooden). origin = ground
  function floridaSign(ctx, t, o = {}) { ctx.save(); ctx.filter = 'blur(4px)'; ell(ctx, 10, 4, 120, 10); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill(); ctx.restore();
    for (const x of [-80, 80]) { rr(ctx, x - 7, -130, 14, 130, 4); ctx.fillStyle = '#7a5030'; ctx.fill(); stroke(ctx, '#3a2010', 2); }
    rr(ctx, -130, -210, 260, 110, 14); const g = ctx.createLinearGradient(0, -210, 0, -100); g.addColorStop(0, '#c8925a'); g.addColorStop(1, '#9a6a3a'); ctx.fillStyle = g; ctx.fill(); stroke(ctx, '#3a2010', 3);
    ctx.strokeStyle = 'rgba(80,40,10,.25)'; ctx.lineWidth = 2; for (let y = -196; y < -104; y += 14) { ctx.beginPath(); ctx.moveTo(-124, y); ctx.lineTo(124, y + 2); ctx.stroke(); }
    ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#fff6e0'; ctx.font = '18px "Nunito-Black"'; ctx.fillText('WELCOME TO', 0, -176); ctx.font = '38px "Nunito-Black"'; ctx.fillText('HOLLYWOOD', 0, -136); ctx.font = '16px "Nunito-Black"'; ctx.fillText('FLORIDA', 0, -112); ctx.restore();
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * 112, -150); ctx.strokeStyle = '#2f8a3a'; ctx.lineWidth = 4; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sx * 10 + (k - 2) * 6, -16, sx * 4 + (k - 2) * 12, -8 + Math.abs(k - 2) * 4); ctx.stroke(); } ctx.restore(); } }
  const FloridaSign = (o = {}) => E({ h: 220 * (o.s ?? 1), in: o.in ?? 'rise', ...o }, (ctx, t) => { ctx.scale(o.s ?? 1, o.s ?? 1); floridaSign(ctx, t, o); });

  // ======================================================================= OLD PHOTO 1923: HOLLYWOODLAND on the hill (sepia), optional bulbs sequence
  function hwlPhoto(ctx, t, o = {}) { const w = o.w ?? 820, h = o.h ?? 470; ctx.save(); ctx.rotate(o.rot ?? -0.02); const night = o.night;
    soft(ctx, () => { rr(ctx, -w / 2 - 22, -h / 2 - 22, w + 44, h + 92, 6); ctx.fillStyle = '#f4ecd8'; ctx.fill(); }, 30, 14, 0.45); rr(ctx, -w / 2 - 22, -h / 2 - 22, w + 44, h + 92, 6); ctx.fillStyle = '#f4ecd8'; ctx.fill();
    ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 3); ctx.clip();
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); if (night) { g.addColorStop(0, '#1a1410'); g.addColorStop(1, '#3a2a1a'); } else { g.addColorStop(0, '#e9d6ae'); g.addColorStop(1, '#b8996a'); } ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = night ? '#2a1e14' : '#9a7a50'; ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); ctx.lineTo(-w / 2, 20); ctx.quadraticCurveTo(-200, -150, 60, -120); ctx.quadraticCurveTo(260, -100, w / 2, 0); ctx.lineTo(w / 2, h / 2); ctx.closePath(); ctx.fill();
    const r = rng(2); ctx.fillStyle = night ? '#1a120c' : '#7a5a34'; for (let i = 0; i < 60; i++) { circ(ctx, (r() - 0.5) * w, -40 + r() * h * 0.6, 4 + r() * 10); ctx.fill(); }
    ctx.save(); ctx.translate(0, -30); ctx.rotate(-0.05); sign(ctx, t, { word: 'HOLLYWOODLAND', mode: 'sepia', s: 0.2, gap: 210, bulbs: o.bulbs }); ctx.restore();
    ctx.globalAlpha = 0.2; for (let i = 0; i < 120; i++) { ctx.fillStyle = r() < 0.5 ? '#2a1a0a' : '#fff6e0'; ctx.fillRect((r() - 0.5) * w, (r() - 0.5) * h, 1 + r() * 2, 1 + r() * 2); } ctx.globalAlpha = 1;
    const vg = ctx.createRadialGradient(0, 0, Math.min(w, h) * 0.3, 0, 0, Math.max(w, h) * 0.7); vg.addColorStop(0, 'rgba(60,35,10,0)'); vg.addColorStop(1, 'rgba(60,35,10,.55)'); ctx.fillStyle = vg; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
    ctx.save(); ctx.font = 'italic 30px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#4a3a2a'; ctx.fillText(o.cap ?? 'Monte Lee · 1923', 0, h / 2 + 36); ctx.restore(); ctx.restore(); }
  const HwlPhoto = (o = {}) => E({ in: 'swing', h: (o.h ?? 470) + 90, ...o }, (ctx, t) => hwlPhoto(ctx, t, { ...o, bulbs: o.bulbs ? (i, tt) => o.bulbs(i, tt) : undefined }));

  // ======================================================================= DANCERS (Bollywood troupe, silhouettes in colour + orange garlands)
  function dancers(ctx, t, o = {}) { const n = o.n ?? 14, w = o.w ?? 1500, r = rng(o.seed ?? 9); const cols = ['#ff3d7f', '#ffb400', '#18b6a8', '#7b4fe0', '#ff6a2a', '#2f7bd6'];
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n + (r() - 0.5) * 20, row = i % 2, s = (o.s ?? 1) * (row ? 0.82 : 1); const ph = r() * TAU; const beat = Math.sin(t * 6.3 + (o.sync ? 0 : ph * 0.3));
      ctx.save(); ctx.translate(x, row ? -40 : 0); ctx.scale(s, s); ctx.translate(0, -Math.abs(beat) * 10); const c = cols[i % cols.length];
      ctx.save(); ctx.filter = 'blur(3px)'; ell(ctx, 0, Math.abs(beat) * 10 + 2, 30, 6); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-20, -80, -16, -110); ctx.lineTo(16, -110); ctx.quadraticCurveTo(20, -80, 34, 0); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); stroke(ctx, rgba(C.ink, 0.6), 2.5);
      rr(ctx, -18, -170, 36, 64, 12); ctx.fillStyle = shade(c, -0.15); ctx.fill(); circ(ctx, 0, -192, 18); ctx.fillStyle = '#b07848'; ctx.fill(); stroke(ctx, rgba(C.ink, 0.6), 2.5); ctx.beginPath(); ctx.ellipse(0, -200, 19, 13, 0, Math.PI, 0); ctx.fillStyle = '#1a1010'; ctx.fill();
      for (const sx of [-1, 1]) { const a = -Math.PI / 2 + sx * (0.4 + 0.5 * (sx > 0 ? beat : -beat)); ctx.beginPath(); ctx.moveTo(sx * 16, -160); ctx.lineTo(sx * 16 + Math.cos(a) * 34, -160 + Math.sin(a) * 34); ctx.lineTo(sx * 16 + Math.cos(a - sx * 0.6) * 60, -160 + Math.sin(a - sx * 0.6) * 60); stroke(ctx, '#b07848', 8); }
      for (let k = 0; k < 7; k++) { circ(ctx, -14 + k * 4.6, -150 + Math.sin(k / 6 * Math.PI) * 12, 5); ctx.fillStyle = k % 2 ? '#ff8a00' : '#ffc400'; ctx.fill(); }
      ctx.restore(); } }
  const Dancers = (o = {}) => E({ h: 240, in: o.in ?? 'rise', ...o }, (ctx, t) => dancers(ctx, t, o));

  // ======================================================================= FIREWORKS (sky, additive)
  function fireworks(ctx, t, o = {}) { const r = rng(o.seed ?? 6), bursts = o.n ?? 6, per = o.period ?? 1.3; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < bursts; b++) { const ph = (t / per + b / bursts) % 1, cyc = Math.floor(t / per + b / bursts); const rr2 = rng(b * 31 + cyc * 7); const x = (o.x0 ?? 200) + rr2() * ((o.x1 ?? 1720) - (o.x0 ?? 200)), y = (o.y0 ?? 80) + rr2() * ((o.y1 ?? 380) - (o.y0 ?? 80)); const col = ['#ffd23f', '#ff5a8a', '#6ad0ff', '#9aff6a', '#ff8a3d'][Math.floor(rr2() * 5)];
      if (ph < 0.2) { const k = ph / 0.2; circ(ctx, x, y + (1 - k) * 300, 4); ctx.fillStyle = 'rgba(255,240,200,.8)'; ctx.fill(); continue; }
      const k = (ph - 0.2) / 0.8, R = 40 + 180 * ease.out(k), a = (1 - k) ** 1.4; for (let i = 0; i < 28; i++) { const an = i / 28 * TAU; const px = x + Math.cos(an) * R, py = y + Math.sin(an) * R + k * k * 60; const g = ctx.createRadialGradient(px, py, 0, px, py, 9); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(px - 9, py - 9, 18, 18); }
      const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.2); g.addColorStop(0, rgba(col, 0.15 * a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - R * 1.2, y - R * 1.2, R * 2.4, R * 2.4); }
    ctx.restore(); void r; }
  const Fireworks = (o = {}) => E({ h: 10, in: 'none', sfx: { in: false }, qa: false, bleed: true, ...o }, (ctx, t) => fireworks(ctx, t, o));

  // ======================================================================= small props for the balls (o.prop on A.Ball)
  const PROP = {
    bat: (ctx, R) => { ctx.save(); ctx.translate(R * 0.95, R * 0.2); ctx.rotate(0.5); rr(ctx, -R * 0.12, -R * 0.9, R * 0.24, R * 0.9, R * 0.06); const g = ctx.createLinearGradient(-R * 0.12, 0, R * 0.12, 0); g.addColorStop(0, '#f2d6a0'); g.addColorStop(1, '#c49a5a'); ctx.fillStyle = g; ctx.fill(); stroke(ctx, C.ink, R * 0.03); rr(ctx, -R * 0.05, 0, R * 0.1, R * 0.45, R * 0.03); ctx.fillStyle = '#2a2a3a'; ctx.fill(); ctx.restore(); },
    pingpong: (ctx, R) => { ctx.save(); ctx.translate(R * 0.95, R * 0.25); ctx.rotate(0.4); circ(ctx, 0, -R * 0.3, R * 0.32); ctx.fillStyle = '#d8202a'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); rr(ctx, -R * 0.06, 0, R * 0.12, R * 0.4, R * 0.04); ctx.fillStyle = '#c49a5a'; ctx.fill(); ctx.restore(); },
    football: (ctx, R) => { ctx.save(); ctx.translate(R * 0.9, R * 0.6); circ(ctx, 0, 0, R * 0.3); ctx.fillStyle = '#fff'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); poly(ctx, [...Array(5)].map((_, k) => [Math.cos(k / 5 * TAU - 1.57) * R * 0.12, Math.sin(k / 5 * TAU - 1.57) * R * 0.12])); ctx.fillStyle = C.ink; ctx.fill(); ctx.restore(); },
    mate: (ctx, R) => { ctx.save(); ctx.translate(R * 0.9, R * 0.45); ell(ctx, 0, 0, R * 0.22, R * 0.26); ctx.fillStyle = '#8a5a2e'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); ctx.beginPath(); ctx.moveTo(R * 0.05, -R * 0.2); ctx.lineTo(R * 0.2, -R * 0.6); stroke(ctx, '#c9ced8', R * 0.05); ctx.restore(); },
    guitar: (ctx, R) => { ctx.save(); ctx.translate(-R * 0.95, R * 0.4); ctx.rotate(-0.6); ell(ctx, 0, 0, R * 0.3, R * 0.36); ctx.fillStyle = '#c8803a'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); circ(ctx, 0, 0, R * 0.08); ctx.fillStyle = '#3a2010'; ctx.fill(); rr(ctx, -R * 0.05, -R * 0.95, R * 0.1, R * 0.62, R * 0.02); ctx.fillStyle = '#5a3a1a'; ctx.fill(); ctx.restore(); },
    hockey: (ctx, R) => { ctx.save(); ctx.translate(R * 0.9, R * 0.1); ctx.rotate(0.3); rr(ctx, -R * 0.04, -R * 0.8, R * 0.08, R * 1.3, R * 0.03); ctx.fillStyle = '#c49a5a'; ctx.fill(); rr(ctx, -R * 0.04, R * 0.45, R * 0.4, R * 0.12, R * 0.04); ctx.fill(); stroke(ctx, C.ink, R * 0.02); ctx.restore(); },
    kangaroo: (ctx, R, t) => { ctx.save(); ctx.translate(-R * 1.45, R * 0.6); ctx.scale(-1, 1); const hop = Math.abs(Math.sin(t * 4)) * R * 0.12; ctx.translate(0, -hop); ctx.fillStyle = '#b8743a'; ell(ctx, 0, -R * 0.5, R * 0.3, R * 0.45); ctx.fill(); stroke(ctx, C.ink, R * 0.03); ell(ctx, R * 0.2, -R * 1.0, R * 0.17, R * 0.14); ctx.fill(); stroke(ctx, C.ink, R * 0.03); ctx.beginPath(); ctx.moveTo(R * 0.12, -R * 1.1); ctx.lineTo(R * 0.06, -R * 1.35); ctx.lineTo(R * 0.2, -R * 1.12); ctx.fill(); ctx.beginPath(); ctx.moveTo(-R * 0.2, -R * 0.2); ctx.quadraticCurveTo(-R * 0.7, -R * 0.1, -R * 0.75, R * 0.1); stroke(ctx, '#b8743a', R * 0.1); ell(ctx, R * 0.28, -R * 1.02, R * 0.03, R * 0.03); ctx.fillStyle = C.ink; ctx.fill();
      if (ctx.__claq) {} ctx.restore(); },
    kangarooClaq: (ctx, R, t) => { PROP.kangaroo(ctx, R, t); ctx.save(); ctx.translate(-R * 1.45 - R * 0.06, R * 0.6 - R * 1.2 - Math.abs(Math.sin(t * 4)) * R * 0.12); clap(ctx, t, { size: 0.32 }); ctx.restore(); },
    icecream: (ctx, R) => {},
    popcorn: (ctx, R) => { ctx.save(); ctx.translate(R * 0.9, R * 0.5); rr(ctx, -R * 0.22, -R * 0.26, R * 0.44, R * 0.5, R * 0.04); ctx.fillStyle = '#e8323c'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); ctx.fillStyle = '#fff'; for (let k = 0; k < 3; k++) ctx.fillRect(-R * 0.15 + k * R * 0.12, -R * 0.26, R * 0.06, R * 0.5); for (let k = 0; k < 5; k++) { circ(ctx, -R * 0.16 + k * R * 0.08, -R * 0.3 - (k % 2) * R * 0.05, R * 0.07); ctx.fillStyle = '#fff6d8'; ctx.fill(); } ctx.restore(); },
    mic: (ctx, R) => { ctx.save(); ctx.translate(R * 0.85, R * 0.35); ctx.rotate(0.5); rr(ctx, -R * 0.06, -R * 0.1, R * 0.12, R * 0.5, R * 0.04); ctx.fillStyle = '#2a2d3a'; ctx.fill(); circ(ctx, 0, -R * 0.16, R * 0.13); ctx.fillStyle = '#c9ced8'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); ctx.restore(); },
    megaphone: (ctx, R) => {},
    batClaq: (ctx, R, t) => { PROP.bat(ctx, R); ctx.save(); ctx.translate(R * 0.95 + R * 0.05, R * 0.2 + R * 0.2); ctx.rotate(0.5); clap(ctx, t, { size: 0.3 }); ctx.restore(); },
    elephantMini: (ctx, R, t) => { ctx.save(); ctx.translate(-R * 1.6, R * 1.0); elephant(ctx, t, { s: R / 300, flip: true }); ctx.restore(); },
    tea: (ctx, R) => { ctx.save(); ctx.translate(R * 0.95, R * 0.45); rr(ctx, -R * 0.14, -R * 0.24, R * 0.28, R * 0.3, R * 0.05); ctx.fillStyle = 'rgba(230,240,250,.8)'; ctx.fill(); stroke(ctx, C.ink, R * 0.03); ctx.fillStyle = '#a0522d'; ctx.fillRect(-R * 0.12, -R * 0.16, R * 0.24, R * 0.18); ctx.restore(); },
  };

  // ---- v2 (volume) versions replace the flat ones everywhere
  const A3 = makeArt3(K, A); A.__clap = clap;
  person = A3.person; coyote = A3.coyote; elephant = A3.elephant; floridaSign = A3.floridaSign;
  dancers = (ctx, t, o = {}) => { const n = o.n ?? 10, w = o.w ?? 1100, cols = ['#ff3d7f', '#ffb400', '#18b6a8', '#7b4fe0', '#ff6a2a', '#2f7bd6'];
    for (const row of [1, 0]) for (let i = row; i < n; i += 2) { const x = -w / 2 + (i + 0.5) * w / n; ctx.save(); ctx.translate(x, row ? -36 : 0); const sc = (o.s ?? 1) * 0.42 * (row ? 0.86 : 1); A3.person(ctx, o.sync ? t : t + i * 0.13, { kind: 'dancer', s: sc, flip: i % 2 === 1, seed: i, look: { top: cols[i % 6], bottom: cols[(i + 2) % 6] }, snow: o.snow }, 0); ctx.restore(); } };
  const pagoda = A3.pagoda, hookRig = A3.hookRig;
  return { pagoda, hookRig, A3, letter, letterSprite, sign, Sign, LH, hook, Hook, letterH, H, coyote, Coyote, person, Fabrica, Cientifica, Turista, thief, Thief, clap, Claqueta,
    cricketBall, petals, marigold, label, hair, elephant, Elephant, walkStar, WalkStar, truck, Truck, floridaSign, FloridaSign, hwlPhoto, HwlPhoto, dancers, Dancers, fireworks, Fireworks, PROP,
    CricketBall: (o = {}) => E({ in: 'popGlow', h: 2 * (o.r ?? 60), ...o }, (ctx, t) => cricketBall(ctx, t, o)),
    Petals: (o = {}) => E({ in: 'pop', h: 120, ...o }, (ctx, t) => petals(ctx, t, o)),
    Marigold: (o = {}) => E({ in: 'popGlow', h: 2 * (o.r ?? 50), ...o }, (ctx, t) => marigold(ctx, t, o)),
    Label: (o = {}) => E({ in: 'flip', h: 300, ...o }, (ctx, t) => label(ctx, t, { ...o, uv: typeof o.uv === 'function' ? o.uv(t) : o.uv, letters: typeof o.letters === 'function' ? o.letters(t) : o.letters, wet: typeof o.wet === 'function' ? o.wet(t) : o.wet })),
    Hair: (o = {}) => E({ in: 'pop', h: 200, ...o }, (ctx, t) => hair(ctx, t, o)),
  };
}
