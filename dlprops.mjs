// dlprops.mjs — props and characters of "¿Quién robó Disneyland?" (screen-space drawings, flat colours + soft shading):
//   Gato (the park's night-shift cat: tabby, one folded ear; awake / talking / asleep / one eye / yawn), GolfCart, Popcorn (the tiny
//   hidden bucket), Note ("TÚ CUMPLES AÑOS. YO CUMPLO SIGLOS."), Pick (toothpick + burnt paper → UV → Danish cake flag), SkyPhone
//   (the thief's photo: Big Dipper → Polaris, the protractor), OldPhoto (17 July 1955), Train (the coaster of the eliminated),
//   Anchor (the hook: the anchor flies from the ship and the chain drags the park), RCBoard (REAL / DE CARTÓN), Visitors (gate
//   counter), FlagRect (a waving flag), Pics (small picture cards for the cameos), Cake.
import * as R3 from './picsreal.mjs';
import * as M3 from './m3d.mjs';
import * as D from './dl3d.mjs';
import { HT, parkSlide } from './dlsets.mjs';
import * as P3 from './pics3d.mjs';
import { drawCat } from './cat.mjs';
import * as PH from './photos.mjs';

export function makeDLProps(K, A, A2, B) {
  const { rr, circ, ell, rgba, shade, mix, rng, TAU, clamp, lerp } = K; const E = A.E; const soft = A.soft; const C = { ink: '#1c2236', navy: '#16264f', red: '#e8323c', gold: '#e8b84a' };
  const text = (ctx, s, x, y, o) => K.text(ctx, s, x, y, { ow: 0, shadow: 0, ...o });
  const lin = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const rad = (ctx, x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const ink = (ctx, w = 4, col = C.ink) => { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); };
  const shadow = (ctx, x, y, w, h, a = 0.35) => { ctx.save(); ctx.filter = 'blur(6px)'; ell(ctx, x, y, w, h); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fill(); ctx.restore(); };
  const talkOf = (S, t, key) => (S?.talkAt ? S.talkAt(t, key) : 0);
  const speakingOf = (S, t, key) => { let s = 0; if (S?.talkAt) for (let k = 0; k < 8; k++) s = Math.max(s, S.talkAt(t - k * 0.08, key) > 0.03 ? 1 - k / 10 : 0); return s; };
  const nameTag = (ctx, nm, y, a) => { if (a <= 0.02) return; ctx.save(); ctx.globalAlpha *= a; const w = K.measure(ctx, nm, 30) + 34; K.slab(ctx, () => rr(ctx, -w / 2, y - 22, w, 44, 22), '#ffffff', { depth: 4, box: [-w / 2, y - 22, w, 44] }); text(ctx, nm, 0, y + 1, { size: 30, color: C.navy }); ctx.restore(); };
  const stateAt = (acts, t, base) => { let s = base; for (const a of acts || []) if (t >= a.t) s = { ...s, ...a }; return s; };

  // ======================================================================= GATO — the witness (origin = ground under the cat)
  function gato(ctx, t, o = {}, talk = 0) { const s = o.s ?? 1; ctx.save(); ctx.scale(s * (o.flip ? -1 : 1), s);
    const st = o.state ?? 'sit', sleep = st === 'sleep', blink = (t % 3.7) < 0.12; const fur = '#e09a4a', furD = '#b8702e', furL = '#f6d2a0', stripe = '#8a4a1e';
    shadow(ctx, 0, 4, 150, 18, 0.35);
    if (sleep) { // curled up: one big oval with the tail wrapped round, the head tucked in
      const br = 1 + Math.sin(t * 1.6) * 0.03; ctx.save(); ctx.scale(1, br);
      ctx.beginPath(); ctx.ellipse(0, -62, 150, 64, 0, 0, TAU); ctx.fillStyle = lin(ctx, 0, -130, 0, 0, [[0, fur], [1, furD]]); ctx.fill(); ink(ctx, 5);
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, -62, 150, 64, 0, 0, TAU); ctx.clip(); for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(k * 34 - 10, -130); ctx.quadraticCurveTo(k * 34 + 10, -80, k * 34 - 6, -40); ink(ctx, 9, rgba(stripe, 0.6)); } ctx.restore();
      ctx.beginPath(); ctx.moveTo(140, -40); ctx.bezierCurveTo(170, 10, 40, 14, -110, -8); ink(ctx, 26, C.ink); ctx.beginPath(); ctx.moveTo(140, -40); ctx.bezierCurveTo(170, 10, 40, 14, -110, -8); ink(ctx, 18, fur);
      // head (tucked, left), closed eyes, folded ear
      ctx.save(); ctx.translate(-92, -82); circ(ctx, 0, 0, 60); ctx.fillStyle = fur; ctx.fill(); ink(ctx, 5);
      ctx.beginPath(); ctx.moveTo(-50, -30); ctx.lineTo(-40, -86); ctx.lineTo(-8, -54); ctx.closePath(); ctx.fillStyle = fur; ctx.fill(); ink(ctx, 5);
      ctx.beginPath(); ctx.moveTo(18, -56); ctx.quadraticCurveTo(52, -70, 54, -36); ctx.lineTo(40, -32); ctx.closePath(); ctx.fillStyle = furD; ctx.fill(); ink(ctx, 5);   // the folded ear
      const oneEye = o.oneEye ? clamp(o.oneEye) : 0;
      for (const sx of [-1, 1]) { if (sx > 0 && oneEye > 0.1) { ell(ctx, 22, 2, 13, 13 * oneEye); ctx.fillStyle = '#c8e05a'; ctx.fill(); ink(ctx, 3); ell(ctx, 22, 2, 3, 10 * oneEye); ctx.fillStyle = C.ink; ctx.fill(); continue; }
        ctx.beginPath(); ctx.arc(sx * 22, 0, 12, 0.2, Math.PI - 0.2); ink(ctx, 4); }
      ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(6, 18); ctx.lineTo(0, 26); ctx.closePath(); ctx.fillStyle = '#e87a8a'; ctx.fill();
      ctx.restore(); ctx.restore();
      for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - u; text(ctx, 'z', -120 + u * 60 + k * 10, -170 - u * 90, { size: 30 + k * 10, color: '#ffffff', ow: 5 }); ctx.restore(); }
      ctx.restore(); return; }
    // sitting upright: tail behind, body, chest, front paws, head with stripes and whiskers
    const yawn = st === 'yawn' ? clamp(Math.sin(clamp(((t - (o.t0 ?? 0)) / 1.4)) * Math.PI)) : 0, stretch = st === 'stretch' ? Math.sin(clamp((t - (o.t0 ?? 0)) / 1.2) * Math.PI) : 0;
    const tw = Math.sin(t * 1.8) * 0.25; ctx.beginPath(); ctx.moveTo(60, -30); ctx.bezierCurveTo(170, -20, 160 + tw * 40, -170, 120 + tw * 60, -220); ink(ctx, 30, C.ink); ctx.beginPath(); ctx.moveTo(60, -30); ctx.bezierCurveTo(170, -20, 160 + tw * 40, -170, 120 + tw * 60, -220); ink(ctx, 21, fur);
    for (let k = 0; k < 4; k++) { const u = 0.35 + k * 0.17; const x = (1 - u) ** 3 * 60 + 3 * (1 - u) ** 2 * u * 170 + 3 * (1 - u) * u * u * (160 + tw * 40) + u ** 3 * (120 + tw * 60), y = (1 - u) ** 3 * -30 + 3 * (1 - u) ** 2 * u * -20 + 3 * (1 - u) * u * u * -170 + u ** 3 * -220; circ(ctx, x, y, 7); ctx.fillStyle = stripe; ctx.fill(); }
    ctx.save(); ctx.translate(0, -stretch * 10);
    ctx.beginPath(); ctx.moveTo(-70, 0); ctx.bezierCurveTo(-90, -120, -60, -190, 0, -200); ctx.bezierCurveTo(60, -190, 90, -120, 70, 0); ctx.closePath(); ctx.fillStyle = lin(ctx, -80, 0, 80, 0, [[0, furD], [0.5, fur], [1, furD]]); ctx.fill(); ink(ctx, 5);
    ctx.save(); ctx.clip(); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(k * 80, -60 - i * 40); ctx.quadraticCurveTo(k * 50, -70 - i * 40, k * 40, -50 - i * 40); ink(ctx, 10, rgba(stripe, 0.7)); } ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, -90, 36, 70, 0, 0, TAU); ctx.fillStyle = furL; ctx.fill();
    for (const sx of [-1, 1]) { rr(ctx, sx * 26 - 20, -40 - stretch * 30 * (sx > 0 ? 1 : 0), 40, 44, 20); ctx.fillStyle = furL; ctx.fill(); ink(ctx, 4); }
    // head
    const tilt = (o.tilt ?? 0) + Math.sin(t * 0.9) * 0.03; ctx.translate(0, -215); ctx.rotate(tilt);
    for (const sx of [-1, 1]) { if (sx > 0) { ctx.beginPath(); ctx.moveTo(30, -50); ctx.quadraticCurveTo(80, -86, 92, -30); ctx.lineTo(62, -28); ctx.closePath(); ctx.fillStyle = furD; ctx.fill(); ink(ctx, 5); continue; }   // the folded ear
      ctx.beginPath(); ctx.moveTo(-76, -20); ctx.lineTo(-64, -110); ctx.lineTo(-20, -62); ctx.closePath(); ctx.fillStyle = fur; ctx.fill(); ink(ctx, 5); ctx.beginPath(); ctx.moveTo(-64, -32); ctx.lineTo(-58, -86); ctx.lineTo(-34, -60); ctx.closePath(); ctx.fillStyle = '#f0a0a8'; ctx.fill(); }
    ell(ctx, 0, 0, 92, 78); ctx.fillStyle = lin(ctx, 0, -80, 0, 80, [[0, fur], [1, furD]]); ctx.fill(); ink(ctx, 5);
    for (const sx of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(sx * 22, -76); ctx.lineTo(sx * 18, -46); ink(ctx, 8, rgba(stripe, 0.8)); }
    ell(ctx, 0, 30, 46, 32); ctx.fillStyle = furL; ctx.fill();
    // eyes: serious, half-lidded; blink; closed when yawning
    const lid = o.lid ?? 0.45; for (const sx of [-1, 1]) { const ex = sx * 36, ey = -8;
      if (blink || yawn > 0.5) { ctx.beginPath(); ctx.arc(ex, ey, 14, 0.2, Math.PI - 0.2); ink(ctx, 5); continue; }
      ell(ctx, ex, ey, 18, 16); ctx.fillStyle = '#c8e05a'; ctx.fill(); ell(ctx, ex + 2, ey, 4, 13); ctx.fillStyle = C.ink; ctx.fill(); circ(ctx, ex - 5, ey - 6, 4); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(ex - 20, ey - 18); ctx.lineTo(ex + 20, ey - 18); ctx.lineTo(ex + 20, ey - 18 + 34 * lid); ctx.quadraticCurveTo(ex, ey - 22 + 34 * lid, ex - 20, ey - 18 + 34 * lid); ctx.closePath(); ctx.fillStyle = fur; ctx.fill(); ctx.beginPath(); ctx.moveTo(ex - 20, ey - 18 + 34 * lid); ctx.quadraticCurveTo(ex, ey - 22 + 34 * lid, ex + 20, ey - 18 + 34 * lid); ink(ctx, 4);
      ell(ctx, ex, ey, 18, 16); ink(ctx, 4); }
    // nose, mouth (talk / yawn), whiskers
    ctx.beginPath(); ctx.moveTo(-9, 16); ctx.lineTo(9, 16); ctx.lineTo(0, 26); ctx.closePath(); ctx.fillStyle = '#e87a8a'; ctx.fill(); ink(ctx, 3);
    const mo = Math.max(talk * 1.1, yawn); if (mo > 0.05) { ell(ctx, 0, 40 + mo * 10, 16 + mo * 8, 6 + mo * 26); ctx.fillStyle = '#6a1a2a'; ctx.fill(); ink(ctx, 3); ell(ctx, 0, 48 + mo * 22, 9 + mo * 4, 4 + mo * 6); ctx.fillStyle = '#e87a8a'; ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(-14, 34); ctx.quadraticCurveTo(-7, 40, 0, 30); ctx.quadraticCurveTo(7, 40, 14, 34); ink(ctx, 3.5); }
    for (const sx of [-1, 1]) for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(sx * 40, 24 + k * 8); ctx.quadraticCurveTo(sx * 80, 18 + k * 12, sx * 118, 14 + k * 18); ink(ctx, 2.5, 'rgba(255,255,255,.9)'); }
    if (o.prop === 'badge') { ctx.save(); ctx.translate(0, 120); K.slab(ctx, () => rr(ctx, -64, -16, 128, 32, 10), '#2647c8', { depth: 3, box: [-64, -16, 128, 32] }); text(ctx, 'TURNO NOCHE', 0, 1, { size: 15, color: '#ffffff' }); ctx.restore(); }
    ctx.restore(); ctx.restore(); }
  /** o: { s, state: 'sit'|'sleep', acts: [{ t, state, t0, oneEye, lid }], name } */
  const Gato = (o = {}) => E({ h: 330 * (o.s ?? 1), in: o.in ?? 'arrive', character: true, ...o, onBake: (me, S, T) => { me._acts = (o.acts || []).map(a => ({ ...a, t: T(a.t), t0: T(a.t) })).sort((a, b) => a.t - b.t); } },
    (ctx, t, me, st, S) => { const s = stateAt(me._acts, t, { state: o.state ?? 'sit', oneEye: 0, lid: o.lid }); const tk = talkOf(S, t, 'gato');
      drawCat(ctx, t, { ...o, ...s, oneEye: s.oneEye ? clamp((t - (s.t0 ?? 0)) / 0.3) : 0 }, tk); if (o.name !== false) nameTag(ctx, 'GATO', -(s.state === 'sleep' ? 230 : 390) * (o.s ?? 1), clamp(speakingOf(S, t, 'gato') * 1.6)); });

  // ======================================================================= GOLF CART (side view, faces right; origin = ground under the middle)
  function cart(ctx, t, o = {}) { const sp = o.spin ?? 0; R3.cart3d(ctx, t, { spin: -sp, flip: o.flip, night: o.night ?? true, part: o.part }); if (o.part === 'front') return; ctx.save(); if (o.flip) ctx.scale(-1, 1);
    if (o.lights) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, 196, -95, 0, 260, [[0, 'rgba(255,240,190,.45)'], [1, 'rgba(255,240,190,0)']]); ctx.beginPath(); ctx.moveTo(196, -95); ctx.lineTo(480, -170); ctx.lineTo(480, 10); ctx.fill(); ctx.restore(); }
    if (o.skid) { ctx.save(); ctx.globalAlpha *= o.skid; ctx.filter = 'blur(6px)'; for (let k = 0; k < 7; k++) { const r = rng(k + 2); circ(ctx, -190 - k * 30 - r() * 20, -20 - r() * 30, 18 + k * 6); ctx.fillStyle = 'rgba(200,190,180,.35)'; ctx.fill(); } ctx.restore(); }
    ctx.restore(); }
  function cart_flat(ctx, t, o = {}) { const sp = o.spin ?? 0; ctx.save(); if (o.flip) ctx.scale(-1, 1); shadow(ctx, 0, 6, 200, 16, 0.4);
    // canopy posts + striped roof
    for (const x of [-120, 110]) { ctx.fillStyle = '#d8dce4'; ctx.fillRect(x - 5, -290, 10, 180); }
    rr(ctx, -150, -312, 300, 30, 12); ctx.fillStyle = '#ffffff'; ctx.fill(); ink(ctx, 4); ctx.save(); rr(ctx, -150, -312, 300, 30, 12); ctx.clip(); for (let k = -6; k < 8; k++) { ctx.fillStyle = '#e8323c'; ctx.fillRect(k * 44, -320, 22, 50); } ctx.restore(); rr(ctx, -150, -312, 300, 30, 12); ink(ctx, 4);
    // body
    ctx.beginPath(); ctx.moveTo(-170, -50); ctx.lineTo(-160, -140); ctx.lineTo(-60, -150); ctx.lineTo(-40, -110); ctx.lineTo(120, -110); ctx.quadraticCurveTo(180, -110, 186, -60); ctx.lineTo(180, -40); ctx.lineTo(-170, -40); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, -150, 0, -40, [[0, '#ffffff'], [1, '#c8d0dc']]); ctx.fill(); ink(ctx, 5);
    rr(ctx, -150, -100, 120, 20, 8); ctx.fillStyle = '#2a5ac8'; ctx.fill(); text(ctx, 'DETECTIVE', -90, -89, { size: 15, color: '#ffffff' });
    circ(ctx, 176, -72, 10); ctx.fillStyle = '#fff4c0'; ctx.fill(); ink(ctx, 3); if (o.lights) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, 186, -72, 0, 180, [[0, 'rgba(255,240,190,.5)'], [1, 'rgba(255,240,190,0)']]); ctx.beginPath(); ctx.moveTo(186, -72); ctx.lineTo(420, -150); ctx.lineTo(420, 10); ctx.fill(); ctx.restore(); }
    // seat + steering wheel
    rr(ctx, -110, -170, 80, 26, 10); ctx.fillStyle = '#3a3a48'; ctx.fill(); ctx.beginPath(); ctx.moveTo(40, -110); ctx.lineTo(20, -190); ink(ctx, 7, '#3a3a48'); ell(ctx, 20, -192, 30, 8); ink(ctx, 6, '#2a2a34');
    for (const x of [-110, 120]) { ctx.save(); ctx.translate(x, -34); circ(ctx, 0, 0, 36); ctx.fillStyle = '#1e1f26'; ctx.fill(); ink(ctx, 4); circ(ctx, 0, 0, 18); ctx.fillStyle = '#c8ccd6'; ctx.fill(); ctx.rotate(sp); for (let k = 0; k < 5; k++) { ctx.rotate(TAU / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, 0); ink(ctx, 3, '#6a707a'); } ctx.restore(); }
    if (o.skid) { ctx.save(); ctx.globalAlpha *= o.skid; for (let k = 0; k < 7; k++) { const r = rng(k + 2); circ(ctx, -170 - k * 30 - r() * 20, -20 - r() * 30, 18 + k * 6); ctx.fillStyle = 'rgba(200,190,180,.35)'; ctx.fill(); } ctx.restore(); }
    ctx.restore(); }
  /** the cart with keys { t, dur, x } (moves); spin follows the speed; skid smoke at the stop */
  const GolfCart = (o = {}) => E({ h: 330, in: 'none', sfx: { in: false }, ...o }, (ctx, t, me) => { const v = me._vx ?? 0; me._sp = (me._sp ?? 0) + (me._lx !== undefined ? (me.x - me._lx) / 36 : 0); me._lx = me.x; cart(ctx, t, { ...o, spin: me._sp, skid: o.skidAt !== undefined ? clamp(1 - Math.abs(t - o.skidAt) / 0.6) : 0 }); });

  // ======================================================================= THE TINY POPCORN BUCKET (count them!)
  function popcorn(ctx, t, o = {}) { const s = o.s ?? 1; ctx.save(); ctx.scale(s, s); ctx.rotate(o.rot ?? 0);
    shadow(ctx, 0, 2, 24, 5, 0.3);
    ctx.beginPath(); ctx.moveTo(-20, -48); ctx.lineTo(20, -48); ctx.lineTo(15, 0); ctx.lineTo(-15, 0); ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.save(); ctx.clip(); for (let k = -3; k <= 3; k++) { ctx.fillStyle = '#e8323c'; ctx.fillRect(k * 12 - 3, -50, 6, 52); } ctx.restore(); ctx.beginPath(); ctx.moveTo(-20, -48); ctx.lineTo(20, -48); ctx.lineTo(15, 0); ctx.lineTo(-15, 0); ctx.closePath(); ink(ctx, 3);
    for (let k = 0; k < 7; k++) { circ(ctx, -16 + k * 5.4, -52 - (k % 2) * 6, 7); ctx.fillStyle = '#fff4d0'; ctx.fill(); ink(ctx, 1.6, '#c8a060'); }
    ctx.restore(); }
  /** o: { x, y, s, peek: [t0, t1] (pops up and hides), roll: dx (rolls in), wink } */
  const Popcorn = (o = {}) => E({ h: 70 * (o.s ?? 1), in: o.in ?? 'popSmall', z: o.z ?? 30, qa: false, sfx: { in: 'pop_soft', gain: -6 }, ...o }, (ctx, t, me) => {
    let dx = 0, rot = 0; if (o.roll) { const u = clamp((t - (me._t0 ??= t)) / 1.1); dx = o.roll * (1 - (1 - u) ** 2) - o.roll; rot = dx / 18; }
    ctx.save(); ctx.translate(dx, 0); popcorn(ctx, t, { s: 1, rot: o.roll ? rot % TAU * (Math.abs(dx) > 2 ? 1 : 0) : (o.rot ?? 0) + Math.sin(t * 3) * 0.05 }); ctx.restore(); });

  // ======================================================================= THE NOTE
  function note(ctx, t, o = {}) { const w = 520, h = 300; ctx.save(); ctx.rotate(o.rot ?? -0.04); shadow(ctx, 10, h / 2 + 6, w * 0.5, 14, 0.3);
    ctx.fillStyle = lin(ctx, -w / 2, -h / 2, w / 2, h / 2, [[0, '#fffdf4'], [1, '#ece2c8']]); ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 2 - 30); ctx.lineTo(w / 2 - 30, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8ccb0'; ctx.beginPath(); ctx.moveTo(w / 2, h / 2 - 30); ctx.lineTo(w / 2 - 30, h / 2 - 30); ctx.lineTo(w / 2 - 30, h / 2); ctx.closePath(); ctx.fill();
    for (let k = 0; k < 6; k++) { ctx.fillStyle = 'rgba(80,120,200,.12)'; ctx.fillRect(-w / 2 + 20, -h / 2 + 50 + k * 42, w - 40, 2); }
    const rv = o.reveal ?? 1; ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w * rv, h); ctx.clip();
    ctx.font = 'italic 700 50px Georgia'; ctx.fillStyle = '#1a2a6a'; ctx.textAlign = 'center'; ctx.fillText('Tú cumples años.', 0, -36); ctx.fillText('Yo cumplo siglos.', 0, 40);
    if (o.circle) { ctx.strokeStyle = C.red; ctx.lineWidth = 6; ell(ctx, 120, 26, 110, 46); ctx.stroke(); }
    ctx.restore(); ctx.restore(); }
  const Note = (o = {}) => E({ in: 'popCard', h: 330 * (o.s ?? 1), ...o, onBake: (me, S, T) => { me._c = o.circleAt !== undefined ? T(o.circleAt) : 1e9; } }, (ctx, t, me) => { ctx.scale(o.s ?? 1, o.s ?? 1); note(ctx, t, { ...o, circle: t >= me._c, reveal: o.write ? clamp((t - (me._w ??= t)) / 1.0) : 1 }); });

  // ======================================================================= THE TOOTHPICK (burnt paper → UV → Danish cake flag)
  function dannebrog(ctx, x, y, w, h, wave = 0, t = 0) { const N = 28; const D = i => Math.sin(t * 4 + i * 0.7 * 10 / N) * wave * i / N;
    // static folds + wave slope → light and shade across the cloth (no outlines: a real fabric flag)
    const sh = i => { const u = i / N; return Math.sin(u * 9.4 + 0.6) * 0.09 + Math.sin(u * 3.1) * 0.05 + (wave ? Math.cos(t * 4 + i * 0.7 * 10 / N) * 0.12 * u : 0); };
    ctx.save(); ctx.filter = 'blur(4px)'; ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x + 4, y + 5, w, h); ctx.restore();
    for (let i = 0; i < N; i++) { const x0 = x + i * w / N, x1 = x + (i + 1) * w / N, d0 = D(i), d1 = D(i + 1);
      const quad = (ya, yb) => { ctx.beginPath(); ctx.moveTo(x0, ya + d0); ctx.lineTo(x1 + 0.6, ya + d1); ctx.lineTo(x1 + 0.6, yb + d1); ctx.lineTo(x0, yb + d0); ctx.closePath(); };
      quad(y, y + h); ctx.fillStyle = '#c8102e'; ctx.fill();
      const cx0 = x + w * 0.33, cw = w * 0.11, cy0 = y + h * 0.44, ch = h * 0.13; ctx.fillStyle = '#f6f4f0';
      if (x1 > cx0 && x0 < cx0 + cw) { const a = Math.max(x0, cx0), b = Math.min(x1, cx0 + cw); ctx.beginPath(); ctx.moveTo(a, y + d0); ctx.lineTo(b + 0.6, y + d1); ctx.lineTo(b + 0.6, y + h + d1); ctx.lineTo(a, y + h + d0); ctx.fill(); }
      quad(cy0, cy0 + ch); ctx.fill();
      const k = sh(i); quad(y, y + h); ctx.fillStyle = k > 0 ? `rgba(255,255,255,${k * 1.6})` : `rgba(40,0,10,${-k * 2.2})`; ctx.fill(); }
    // fabric weave and a soft top highlight
    ctx.save(); ctx.globalAlpha *= 0.07; ctx.fillStyle = '#000'; for (let yy = 0; yy < h; yy += 3) ctx.fillRect(x, y + yy, w, 1); ctx.restore();
    ctx.fillStyle = lin(ctx, 0, y, 0, y + h, [[0, 'rgba(255,255,255,0.12)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.12)']]); ctx.fillRect(x, y + Math.min(D(0), 0), w, h); }
  function pick(ctx, t, o = {}) { const L = 420, burn = clamp(o.burn ?? 1), uv = clamp(o.uv ?? 0), full = clamp(o.full ?? 0); ctx.save(); ctx.rotate(o.rot ?? -0.2);
    // the toothpick: birch wood, rounded, with grain and a soft shadow
    ctx.save(); ctx.filter = 'blur(5px)'; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.moveTo(-L / 2 + 6, 10); ctx.lineTo(L / 2 + 6, 10); ctx.lineTo(L / 2 - 14, 18); ctx.lineTo(-L / 2 + 6, 18); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(-L / 2, -4); ctx.lineTo(L / 2 - 26, -5); ctx.quadraticCurveTo(L / 2 - 8, -2, L / 2, 0); ctx.quadraticCurveTo(L / 2 - 8, 2, L / 2 - 26, 5); ctx.lineTo(-L / 2, 4); ctx.quadraticCurveTo(-L / 2 - 3, 0, -L / 2, -4); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, -5, 0, 5, [[0, '#f8e6c0'], [0.35, '#e8c890'], [1, '#a87a48']]); ctx.fill(); ctx.save(); ctx.clip(); const rg = rng(9); for (let k = 0; k < 14; k++) { ctx.strokeStyle = `rgba(120,80,40,${0.15 + rg() * 0.2})`; ctx.lineWidth = 0.8; ctx.beginPath(); const yy = -4 + rg() * 8; ctx.moveTo(-L / 2, yy); ctx.lineTo(L / 2, yy + (rg() - 0.5) * 2); ctx.stroke(); } ctx.restore();
    ctx.save(); ctx.translate(-L / 2 + 30, -8); const w = 150, h = 100;
    // the paper: clean flag under, the burnt crust on top fading with uv
    if (uv > 0 || full > 0) dannebrog(ctx, 0, -h, w, h, 3 * full, t);
    const ba = burn * (1 - Math.max(uv * 0.85, full));
    if (ba > 0.01) { ctx.save(); ctx.globalAlpha *= ba; const r = rng(5); const edge = []; for (let k = 0; k <= 16; k++) edge.push([k * w / 16, -h + (r() - 0.3) * 16 + (k % 3 === 0 ? 10 : 0)]); const rEdge = []; for (let k = 0; k <= 8; k++) rEdge.push([w + (r() - 0.5) * 12 - (k % 2) * 8, -h + k * h / 8]);
      const path = () => { ctx.beginPath(); ctx.moveTo(0, 0); for (const p of edge) ctx.lineTo(...p); for (const p of rEdge) ctx.lineTo(p[0], p[1]); ctx.lineTo(w * 0.9, 0); ctx.closePath(); };
      ctx.save(); ctx.filter = 'blur(5px)'; ctx.translate(5, 6); path(); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill(); ctx.restore();
      path(); ctx.fillStyle = rad(ctx, w * 0.35, -h * 0.55, 4, w * 0.9, [[0, '#2a1c12'], [0.45, '#18100a'], [0.8, '#3a2414'], [1, '#6a4020']]); ctx.fill();
      ctx.save(); path(); ctx.clip();
      // charred texture: blotches, cracks, grey ash, a brown scorched band near the stick where the paper survived
      for (let k = 0; k < 60; k++) { const x = r() * w, y = -r() * h, R = 3 + r() * 12; ctx.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.2 + r() * 0.3})` : `rgba(120,110,100,${0.08 + r() * 0.15})`; ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.6, r() * 3, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; for (let k = 0; k < 10; k++) { let x = r() * w, y = -r() * h; ctx.beginPath(); ctx.moveTo(x, y); for (let q = 0; q < 4; q++) { x += (r() - 0.5) * 24; y += (r() - 0.5) * 18; ctx.lineTo(x, y); } ctx.stroke(); }
      ctx.fillStyle = lin(ctx, 0, 0, 0, -26, [[0, 'rgba(150,96,50,0.85)'], [1, 'rgba(150,96,50,0)']]); ctx.fillRect(0, -30, w, 30);
      ctx.restore();
      // the still-glowing rim
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = 'blur(2px)'; ctx.strokeStyle = `rgba(255,110,30,${0.45 + 0.2 * Math.sin(t * 7)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...edge[0]); for (const p of edge) ctx.lineTo(...p); for (const p of rEdge) ctx.lineTo(...p); ctx.stroke(); ctx.restore();
      ctx.restore(); }
    if (full > 0.5) { ctx.save(); ctx.filter = 'blur(3px)'; ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 3; ctx.strokeRect(0, -h, w, h); ctx.restore(); } ctx.restore();
    if (uv > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, -L / 2 + 100, -60, 0, 320, [[0, rgba('#9a5aff', 0.16 * uv * (1 - 0.9 * full))], [1, rgba('#6a2aff', 0)]]); ctx.fillRect(-400, -400, 800, 800); ctx.restore(); }
    ctx.restore(); }
  const Pick = (o = {}) => E({ in: 'popCard', h: 260 * (o.s ?? 1), ...o, onBake: (me, S, T) => { me._uv = o.uvAt !== undefined ? T(o.uvAt) : 1e9; me._full = o.fullAt !== undefined ? T(o.fullAt) : 1e9; } },
    (ctx, t, me) => { ctx.scale(o.s ?? 1, o.s ?? 1); pick(ctx, t, { ...o, uv: clamp((t - me._uv) / 1.2), full: clamp((t - me._full) / 0.8) }); });
  /** a UV lamp beam from above (violet) */
  const UVLamp = (o = {}) => E({ h: 600, in: 'fade', z: o.z ?? 40, qa: false, ...o }, (ctx, t) => { ctx.save(); rr(ctx, -90, -300, 180, 50, 14); ctx.fillStyle = '#2a2a3a'; ctx.fill(); ink(ctx, 4); rr(ctx, -70, -256, 140, 14, 6); ctx.fillStyle = '#c8a0ff'; ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lin(ctx, 0, -250, 0, 260, [[0, 'rgba(160,100,255,.55)'], [1, 'rgba(120,60,255,0)']]); ctx.beginPath(); ctx.moveTo(-70, -250); ctx.lineTo(70, -250); ctx.lineTo(260 + Math.sin(t * 20) * 3, 260); ctx.lineTo(-260, 260); ctx.fill(); ctx.restore(); });

  // ======================================================================= PHONE with the thief's photo of the sky
  const BIG_DIPPER = [[-150, 20], [-95, 0], [-40, 6], [8, 30], [26, 88], [96, 92], [108, 34]];   // handle → bowl (photo px, phone-local)
  const POLARIS = [150, -230];
  function skyPhone(ctx, t, o = {}) { const w = 420, h = 760; ctx.save();
    shadow(ctx, 0, h / 2 + 14, w * 0.46, 16, 0.35); K.slab(ctx, () => rr(ctx, -w / 2, -h / 2, w, h, 54), '#1a1c24', { depth: 10, side: '#0a0b10', box: [-w / 2, -h / 2, w, h] });
    rr(ctx, -w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 42); ctx.save(); ctx.clip();
    if (o.notify !== undefined && o.notify < 1) { ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#2a3a6a'], [1, '#6a4a8a']]); ctx.fillRect(-w / 2, -h / 2, w, h);
      text(ctx, '03:07', 0, -230, { size: 90, color: '#ffffff' }); const a = clamp(o.notifyA ?? 1); ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, -60 + (1 - a) * -30);
      K.slab(ctx, () => rr(ctx, -180, -64, 360, 128, 24), 'rgba(255,255,255,.92)', { depth: 4, box: [-180, -64, 360, 128] }); text(ctx, 'NÚMERO OCULTO', 0, -26, { size: 30, color: C.navy }); text(ctx, 'Te ha enviado una foto', 0, 22, { size: 26, color: '#4a5470' }); ctx.restore(); ctx.restore();
      ctx.beginPath(); ctx.arc(0, -h / 2 + 34, 8, 0, TAU); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore(); return; }
    ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#04060e'], [0.7, '#0e1630'], [1, '#1a1a38']]); ctx.fillRect(-w / 2, -h / 2, w, h);
    const r = rng(9); for (let i = 0; i < 160; i++) { const x = (r() - 0.5) * w, y = (r() - 0.5) * h * 0.9 - 40, s = r() * 1.8 + 0.4; circ(ctx, x, y, s); ctx.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`; ctx.fill(); }
    // horizon silhouette (no landmark at all)
    ctx.fillStyle = '#05060c'; ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); ctx.lineTo(-w / 2, h / 2 - 120); for (let x = -w / 2; x <= w / 2; x += 20) ctx.lineTo(x, h / 2 - 120 - (Math.sin(x * 0.05) * 10 + 14)); ctx.lineTo(w / 2, h / 2); ctx.fill();
    const sc = 0.95, oy = 40; const P = ([x, y]) => [x * sc, y * sc + oy];
    for (const p of BIG_DIPPER) { const [x, y] = P(p); circ(ctx, x, y, 5); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, x, y, 0, 18, [[0, 'rgba(200,220,255,.6)'], [1, 'rgba(200,220,255,0)']]); ctx.fillRect(x - 18, y - 18, 36, 36); ctx.restore(); }
    { const [x, y] = P(POLARIS); circ(ctx, x, y, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, x, y, 0, 30, [[0, 'rgba(255,250,220,.8)'], [1, 'rgba(255,250,220,0)']]); ctx.fillRect(x - 30, y - 30, 60, 60); ctx.restore(); }
    const dr = clamp(o.dipper ?? 0); if (dr > 0) { ctx.save(); ctx.strokeStyle = 'rgba(255,214,90,.9)'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.beginPath(); const pts = [...BIG_DIPPER, BIG_DIPPER[3]].map(P); const n = Math.max(2, Math.ceil(dr * pts.length)); pts.slice(0, n).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.restore(); }
    const ar = clamp(o.arrow ?? 0); if (ar > 0) { const [x0, y0] = P(BIG_DIPPER[6]), [x1, y1] = P(BIG_DIPPER[5]), [px, py] = P(POLARIS); const dx = x0 - x1, dy = y0 - y1; const ex = lerp(x0, px - 10, ar), ey = lerp(y0, py + 14, ar);
      ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(ex, ey); ctx.stroke(); if (ar > 0.95) { circ(ctx, px, py, 26); ctx.stroke(); } ctx.restore(); }
    const pr = clamp(o.protractor ?? 0); if (pr > 0) { const [hx] = [0]; const hy = h / 2 - 130; ctx.save(); ctx.globalAlpha *= pr; ctx.translate(-120, hy); ctx.fillStyle = 'rgba(120,200,255,.18)'; ctx.beginPath(); ctx.arc(0, 0, 300, -Math.PI / 2, 0); ctx.lineTo(0, 0); ctx.fill(); ctx.strokeStyle = 'rgba(160,220,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 300, -Math.PI / 2, 0); ctx.stroke();
      for (let d = 0; d <= 90; d += 10) { const a = -d * Math.PI / 180; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 280, Math.sin(a) * 280); ctx.lineTo(Math.cos(a) * 300, Math.sin(a) * 300); ctx.stroke(); }
      const [px, py] = P(POLARIS); const ang = Math.atan2(-(py - hy), px + 120); const shown = Math.min(ang, clamp(o.needle ?? 1) * ang); ctx.strokeStyle = C.red; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-shown) * 300, Math.sin(-shown) * 300); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 90, 0, -shown, true); ctx.stroke(); const deg = Math.round(shown * 180 / Math.PI); text(ctx, `${deg}°`, 150, -60, { size: 40, color: '#ffd23f', ow: 4 }); ctx.restore(); }
    if (o.caption !== false) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(-w / 2, h / 2 - 116, w, 70); text(ctx, 'BUENAS NOCHES', 0, h / 2 - 96, { size: 24, color: '#ffffff' }); text(ctx, 'DESDE MI CAPITAL', 0, h / 2 - 66, { size: 24, color: '#ffffff' }); }
    ctx.restore(); ctx.beginPath(); ctx.arc(0, -h / 2 + 34, 8, 0, TAU); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore(); }
  /** keys: notify0 (time the notification shows), photoAt, dipperAt, arrowAt, protractorAt */
  const SkyPhone = (o = {}) => E({ in: o.in ?? 'rise', h: 800 * (o.s ?? 1), hud: o.hud ?? true, z: o.z ?? 84, ...o, onBake: (me, S, T) => { const f = k => (o[k] !== undefined ? T(o[k]) : 1e9); me._k = { photo: f('photoAt'), dip: f('dipperAt'), arr: f('arrowAt'), pro: f('protractorAt'), n0: f('notifyAt') }; } },
    (ctx, t, me) => { const k = me._k; ctx.scale(o.s ?? 1, o.s ?? 1); const buzz = t < k.photo && t > k.n0 && t < k.n0 + 0.6 ? Math.sin(t * 90) * 4 : 0; ctx.translate(buzz, 0);
      skyPhone(ctx, t, { notify: t < k.photo ? 0 : undefined, notifyA: clamp((t - k.n0) / 0.3), dipper: (t - k.dip) / 1.2, arrow: (t - k.arr) / 0.9, protractor: (t - k.pro) / 0.4, needle: (t - k.pro - 0.4) / 1.0, caption: o.caption }); });

  // ======================================================================= OLD PHOTO 17 JULY 1955 (sepia crowd under a brutal sun)
  function oldPhoto55(ctx, t, w, h, o = {}) { return R3.photo55(ctx, t, w, h, o); }
  function oldPhoto55_flat(ctx, t, w, h, o = {}) { ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#e8dcc0'], [0.55, '#c8b490'], [1, '#8a7658']]); ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, w * 0.3, -h * 0.32, 0, h * 0.7, [[0, 'rgba(255,250,230,.7)'], [1, 'rgba(255,250,230,0)']]); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
    // castle silhouette far away
    ctx.fillStyle = '#9a8868'; ctx.fillRect(-60, -40, 120, 60); for (const [x, hh] of [[-60, 70], [-30, 90], [0, 120], [30, 90], [60, 70]]) { ctx.fillRect(x - 8, -40 - hh + 30, 16, hh - 30); ctx.beginPath(); ctx.moveTo(x - 12, -40 - hh + 30); ctx.lineTo(x, -40 - hh); ctx.lineTo(x + 12, -40 - hh + 30); ctx.fill(); }
    // the crowd: rows of heads and hats
    const r = rng(3); for (let row = 0; row < 7; row++) { const y = -10 + row * 26, s = 0.6 + row * 0.12; for (let i = 0; i < 26; i++) { const x = -w / 2 + (i + r() * 0.6) * (w / 24); const c = ['#5a4a38', '#3a2e22', '#7a6a50', '#4a3c2c'][Math.floor(r() * 4)];
      ell(ctx, x, y + 18 * s, 14 * s, 20 * s); ctx.fillStyle = c; ctx.fill(); circ(ctx, x, y, 9 * s); ctx.fillStyle = '#b8a07a'; ctx.fill(); if (r() < 0.5) { ell(ctx, x, y - 7 * s, 15 * s, 4 * s); ctx.fillStyle = '#e8dcc0'; ctx.fill(); rr(ctx, x - 8 * s, y - 14 * s, 16 * s, 8 * s, 2); ctx.fill(); } } }
    // heat shimmer + grain + scratches
    ctx.save(); ctx.globalAlpha = 0.18; const g = rng(Math.floor(t * 12)); for (let i = 0; i < 300; i++) { ctx.fillStyle = g() < 0.5 ? '#000' : '#fff'; ctx.fillRect((g() - 0.5) * w, (g() - 0.5) * h, 2, 2); } ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.5; for (let k = 0; k < 3; k++) { const x = (rng(k + Math.floor(t * 3))() - 0.5) * w; ctx.beginPath(); ctx.moveTo(x, -h / 2); ctx.lineTo(x + 6, h / 2); ctx.stroke(); }
    if (o.date !== false) { ctx.fillStyle = 'rgba(20,14,8,.8)'; ctx.fillRect(-w / 2, h / 2 - 60, w, 60); text(ctx, '17 DE JULIO DE 1955', 0, h / 2 - 30, { size: 34, color: '#f4e8c8' }); } }

  // ======================================================================= THE COASTER TRAIN (rides the vagón path; passengers = country codes)
  /** o: { codes: [...], keys: [{ t, u, dur, ease }], u0, cars, scream: [[t0, t1]], bar: true, upsideBRA } — u = arc position of the FRONT car */
  const Train = (o = {}) => E({ x: 0, y: 0, h: 1080, z: o.z ?? 14, in: 'none', sfx: { in: false }, qa: false, bleed: true, character: true, ...o,
    onBake: (me, S, T) => { me._keys = (o.keys || []).map(k => ({ ...k, t: T(k.t) })).sort((a, b) => a.t - b.t); } }, (ctx, t, me, st, S) => {
    const V = o.vAt; let u = o.u0 ?? 0.05; for (const k of me._keys) { if (t < k.t) break; const e = clamp((t - k.t) / (k.dur ?? 1)); const f = k.ease === 'in' ? e * e : k.ease === 'out' ? 1 - (1 - e) ** 2 : k.ease === 'lin' ? e : e * e * (3 - 2 * e); u = lerp(k.from ?? u, k.u, f); if (e >= 1) u = k.u; }
    const codes = o.codes || [], nCars = o.cars ?? Math.max(2, Math.ceil(codes.length / 2)), gap = o.gap ?? 0.026;
    for (let c = nCars - 1; c >= 0; c--) { const p = V(u - c * gap); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang);
      // two passengers per car (balls sit in the car, the lap bar over them)
      for (let k = 0; k < 2; k++) { const code = codes[c * 2 + k]; if (!code) continue; const R = o.r ?? 34; const tk = talkOf(S, t, code);
        let ex = 'happy'; const sc = (o.scream || []).some(([a, b]) => t >= a && t <= b); if (sc) ex = 'shock'; if (o.expr?.[code]) ex = o.expr[code];
        ctx.save(); ctx.translate(-26 + k * 52, -44 - (sc ? Math.abs(Math.sin(t * 20 + k)) * 4 : 0)); if (code === 'BRA' && o.juggle) { ctx.save(); ctx.translate(0, -R - 26 - Math.abs(Math.sin(t * 6)) * 30); circ(ctx, 0, 0, 13); ctx.fillStyle = '#ffffff'; ctx.fill(); ink(ctx, 3); ctx.beginPath(); ctx.arc(0, 0, 13, 0.4, 1.6); ink(ctx, 2); ctx.restore(); }
        A.ball(ctx, t, code, { r: R, expr: ex, seed: c * 2 + k, speaking: tk > 0.02 ? 1 : 0 }, tk); ctx.restore(); }
      // the car body (red, gold trim) + lap bar + wheels
      ctx.beginPath(); ctx.moveTo(-66, -40); ctx.lineTo(66, -40); ctx.quadraticCurveTo(76, -40, 74, -20); ctx.lineTo(68, -6); ctx.lineTo(-68, -6); ctx.lineTo(-74, -20); ctx.quadraticCurveTo(-76, -40, -66, -40); ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, -40, 0, -6, [[0, '#ff5a4a'], [1, '#a81a1a']]); ctx.fill(); ink(ctx, 4); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-66, -34, 132, 5);
      if (o.bar !== false) { ctx.beginPath(); ctx.moveTo(-60, -40); ctx.quadraticCurveTo(-30, -70, 0, -58); ctx.quadraticCurveTo(30, -70, 60, -40); ink(ctx, 8, '#2a2f3a'); ctx.beginPath(); ctx.moveTo(-60, -40); ctx.quadraticCurveTo(-30, -70, 0, -58); ctx.quadraticCurveTo(30, -70, 60, -40); ink(ctx, 4, '#c8ccd6'); }
      for (const x of [-44, 44]) { circ(ctx, x, -2, 9); ctx.fillStyle = '#2a2a30'; ctx.fill(); }
      ctx.restore(); }
    // name tags of the speakers
    for (let c = 0; c < nCars; c++) for (let k = 0; k < 2; k++) { const code = codes[c * 2 + k]; if (!code) continue; const sp = speakingOf(S, t, code); if (sp < 0.05) continue; const p = V(u - c * gap); ctx.save(); ctx.translate(p.x - 26 + k * 52, p.y - 150); nameTag(ctx, K.country(code).es.toUpperCase(), 0, clamp(sp * 1.6)); ctx.restore(); }
  });

  // ======================================================================= THE ANCHOR (hook): ship crane → arc → castle spire; then the chain drags the park
  const Anchor = (o = {}) => E({ x: 0, y: 0, h: 1080, z: o.z ?? -60, in: 'none', sfx: { in: false }, qa: false, bleed: true, ...o }, (ctx, t) => {
    const T = { ...HT, ...(o.T ?? {}) }; const cam = o.cam; const sp = parkSlide(t, T); const P = q => cam.proj(q);
    const shipX = o.shipX ?? -250, shipY = 760; const su = clamp((t - T.slide1 + 0.3) / 2.5); const sx = shipX - 200 * su * su, sy = shipY + 300 * su;
    const tip = P(D.shipCraneTip(sx, sy, { len: 260 })), spire = P([0, 175 + sp.dy, 23.4 * 1.4 * 0.95 + sp.lift]);
    if (t < T.anchor0) return;
    const fly = clamp((t - T.anchor0) / (T.hit - T.anchor0)); let ax, ay; if (fly < 1) { const e = fly; ax = lerp(tip[0], spire[0], e); ay = lerp(tip[1], spire[1], e) - Math.sin(e * Math.PI) * 360; } else { ax = spire[0]; ay = spire[1]; }
    // the chain: slack catenary while flying, taut after
    const taut = clamp((t - T.hit) / (T.taut - T.hit)); ctx.save(); ctx.lineCap = 'round'; const sag = (1 - taut) * 140 + 10; ctx.beginPath(); const N = 40; for (let i = 0; i <= N; i++) { const u = i / N; const x = lerp(tip[0], ax, u), y = lerp(tip[1], ay, u) + Math.sin(u * Math.PI) * sag * (fly < 1 ? 1.4 : 1) + (fly < 1 ? -Math.sin(u * Math.PI) * 300 * Math.sin(fly * Math.PI) * u : 0); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = 'rgba(10,12,20,.9)'; ctx.lineWidth = 10; ctx.stroke(); ctx.setLineDash([9, 6]); ctx.strokeStyle = '#d8dce6'; ctx.lineWidth = 6; ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    // the anchor itself
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(fly < 1 ? fly * 5 : Math.sin(t * 6) * 0.04 * (1 - taut)); const s = o.s ?? 1.25; ctx.scale(s, s);
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(0, 40); ink(ctx, 14, C.ink); ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(0, 40); ink(ctx, 8, '#5a606e');
    ctx.beginPath(); ctx.moveTo(-40, 14); ctx.quadraticCurveTo(-36, 50, 0, 46); ctx.quadraticCurveTo(36, 50, 40, 14); ink(ctx, 14, C.ink); ctx.beginPath(); ctx.moveTo(-40, 14); ctx.quadraticCurveTo(-36, 50, 0, 46); ctx.quadraticCurveTo(36, 50, 40, 14); ink(ctx, 8, '#5a606e');
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 40, 14); ctx.lineTo(sx * 52, 0); ctx.lineTo(sx * 30, 8); ctx.closePath(); ctx.fillStyle = '#5a606e'; ctx.fill(); ink(ctx, 3); }
    ctx.beginPath(); ctx.moveTo(-22, -28); ctx.lineTo(22, -28); ink(ctx, 12, C.ink); ctx.beginPath(); ctx.moveTo(-22, -28); ctx.lineTo(22, -28); ink(ctx, 6, '#5a606e'); circ(ctx, 0, -54, 10); ink(ctx, 8, C.ink); circ(ctx, 0, -54, 10); ink(ctx, 4, '#8a8e98'); ctx.restore();
    // impact sparks
    if (t > T.hit && t < T.hit + 0.5) { const v = (t - T.hit) / 0.5, r = rng(4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 30 + v * (80 + r() * 140); circ(ctx, spire[0] + Math.cos(a) * d, spire[1] + Math.sin(a) * d * 0.7 + v * v * 80, 3.5 * (1 - v) + 1); ctx.fillStyle = `rgba(255,${200 + r() * 55},120,${1 - v})`; ctx.fill(); } ctx.restore(); }
    // dust from under the cloth while it slides
    if (sp.u > 0 && sp.u < 1) { const r = rng(9); ctx.save(); ctx.filter = 'blur(14px)'; for (let i = 0; i < 24; i++) { const x = 100 + r() * 1720; const y = 760 + r() * 60; ctx.globalAlpha = 0.28 * Math.sin(sp.u * Math.PI); circ(ctx, x + (r() - 0.5) * 40, y - sp.u * 50, 30 + r() * 50); ctx.fillStyle = '#b8a890'; ctx.fill(); } ctx.restore(); }
  });

  // ======================================================================= REAL / DE CARTÓN board
  function rcBoard(ctx, t, o = {}) { const w = 800, h = 300, ans = o.ans;
    K.slab(ctx, () => rr(ctx, -w / 2, -h / 2, w, h, 30), '#ffffff', { depth: 12, side: '#7a1420', box: [-w / 2, -h / 2, w, h] });
    rr(ctx, -w / 2, -h / 2, w, 70, 30); ctx.save(); ctx.clip(); ctx.fillStyle = '#c81c2c'; ctx.fillRect(-w / 2, -h / 2, w, 70); ctx.restore(); text(ctx, `¿REAL O DE CARTÓN? · ${o.n ?? 1}`, 0, -h / 2 + 36, { size: 38, color: '#ffffff' });
    for (const [x, L, c] of [[-190, 'REAL', '#14a85a'], [190, 'DE CARTÓN', '#b8864a']]) { const on = ans && L === ans; const lit = on ? clamp(o.lit ?? 1) : 0; const sc = 1 + 0.06 * lit;
      ctx.save(); ctx.translate(x, 50); ctx.scale(sc, sc); K.slab(ctx, () => rr(ctx, -170, -60, 340, 120, 26), lit > 0.5 ? c : mix('#eef1f8', c, 0.12), { depth: 8, side: shade(c, -0.35), box: [-170, -60, 340, 120] });
      text(ctx, L, 0, 4, { size: 44, color: lit > 0.5 ? '#ffffff' : shade(c, -0.2) }); ctx.restore(); } }
  const RCBoard = (o = {}) => E({ in: 'flip', h: 320, hud: true, z: 85, ...o, onBake: (me, S, T) => { me._ta = o.ansAt !== undefined ? T(o.ansAt) : 1e9; } }, (ctx, t, me) => rcBoard(ctx, t, { ...o, ans: t >= me._ta ? o.ans : null, lit: clamp((t - me._ta) / 0.25) }));

  // ======================================================================= HUD: gate visitors counter (under the clock)
  const Visitors = (o = {}) => E({ hud: true, z: 89, x: o.x ?? 1680, y: o.y ?? 262, h: 90, in: o.in ?? 'none', sfx: { in: false }, keepOut: true, ...o, onBake: (me, S, T) => { me._v = (o.vals || []).map(a => ({ ...a, t: T(a.t) })); } }, (ctx, t, me) => {
    let v = o.v ?? 0, v0 = v, tc = -9; for (const a of me._v || []) if (t >= a.t) { v0 = v; v = a.v; tc = a.t; } const u = clamp((t - tc) / 0.8); const shown = Math.round(lerp(v0, v, 1 - (1 - u) ** 3));
    const w = 340, h = 76; K.slab(ctx, () => rr(ctx, -w / 2, -h / 2, w, h, 18), '#ffffff', { depth: 6, side: '#2647a8', box: [-w / 2, -h / 2, w, h] });
    text(ctx, 'VISITANTES EN LA PUERTA', 0, -h / 2 + 20, { size: 18, color: '#4a5a8a' }); K.fitText(ctx, shown.toLocaleString('es-ES').replace(/,/g, '.'), 0, 14, w - 40, { size: 38, color: C.navy, ow: 0, shadow: 0 }); });

  // ======================================================================= FLAGS (rectangular, waving) from the engine's flag images
  function flagRect(ctx, code, w, t, wave = 1) { const F = globalThis.__PANDA_FLAGS__; const c = K.country(code); const img = F && c.a2 ? F[c.a2.toLowerCase()] : null; const h = w * (img ? img.height / img.width : 0.62); const N = 16;
    for (let i = 0; i < N; i++) { const sx = i / N, d0 = Math.sin(t * 4 + i * 0.5) * 10 * wave * sx; ctx.save(); ctx.beginPath(); ctx.rect(sx * w - 0.5, d0 - 2, w / N + 1, h + 4); ctx.clip(); if (img) ctx.drawImage(img, 0, d0, w, h); else { ctx.fillStyle = '#ccc'; ctx.fillRect(0, d0, w, h); }
      ctx.fillStyle = `rgba(0,0,0,${0.12 * (0.5 + 0.5 * Math.sin(t * 4 + i * 0.5)) * wave})`; ctx.fillRect(sx * w, d0, w / N + 1, h); ctx.restore(); }
    ctx.strokeStyle = 'rgba(28,34,54,.6)'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, w, h); return h; }
  /** a flag on a pole; o.highlight draws the shifted vertical bar of the nordic cross */
  const FlagPole = (code, o = {}) => E({ h: (o.w ?? 260) * 0.7 + 200, in: o.in ?? 'rise', ...o }, (ctx, t) => { const w = o.w ?? 260; ctx.fillStyle = '#c8ccd6'; ctx.fillRect(-4, -w * 0.75 - 180, 8, w * 0.75 + 180); circ(ctx, 0, -w * 0.75 - 186, 9); ctx.fillStyle = C.gold; ctx.fill();
    ctx.save(); ctx.translate(4, -w * 0.75 - 170); const h = flagRect(ctx, code, w, t, 1); if (o.mark) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.setLineDash([12, 8]); ctx.strokeRect(w * (o.mark[0] ?? 0.3), -6, w * (o.mark[1] ?? 0.14), h + 12); } ctx.restore(); });
  /** a cartoon flag drawing (shape only, dark) for the cat's memory */
  const CrossShape = (o = {}) => E({ h: 260, in: 'popCard', hud: true, z: 84, ...o }, (ctx, t) => { const w = 340, h = 230; K.slab(ctx, () => rr(ctx, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 20), '#ffffff', { depth: 8, side: '#16264f', box: [-w / 2 - 14, -h / 2 - 14, w + 28, h + 28] });
    ctx.fillStyle = '#2a2e3e'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#9aa0b4'; const cx = o.centered ? 0 : -w * 0.14; ctx.fillRect(cx - 18, -h / 2, 36, h); ctx.fillRect(-w / 2, -18, w, 36);
    if (o.mast !== false) { ctx.fillStyle = '#c8ccd6'; ctx.fillRect(-w / 2 - 10, -h / 2 - 10, 8, h + 60); text(ctx, 'MÁSTIL', -w / 2 + 30, h / 2 + 34, { size: 22, color: C.navy }); } });

  // ======================================================================= PICTURE CARDS (small vector illustrations for the cameos)
  const sky = (ctx, w, h, a = '#8fc4f0', b = '#e6f2fa') => { ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, a], [1, b]]); ctx.fillRect(-w / 2, -h / 2, w, h); };
  const ground = (ctx, w, h, y, col) => { ctx.fillStyle = col; ctx.fillRect(-w / 2, y, w, h / 2 - y); };
  const PICS = {
    _real: true,
    matterhorn: (ctx, t, w, h) => { sky(ctx, w, h); ctx.fillStyle = '#6a6a72'; ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); ctx.lineTo(-60, -h / 2 + 50); ctx.lineTo(-30, -h / 2 + 30); ctx.lineTo(w / 2, h / 2); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-108, -40); ctx.lineTo(-60, -h / 2 + 50); ctx.lineTo(-30, -h / 2 + 30); ctx.lineTo(30, -30); ctx.lineTo(0, -50); ctx.lineTo(-40, -20); ctx.fill(); ground(ctx, w, h, h / 2 - 50, '#5a8a3a'); },
    titicaca: (ctx, t, w, h) => { sky(ctx, w, h, '#4a8ad8', '#c8e0f4'); ctx.fillStyle = '#8a7a9a'; ctx.beginPath(); ctx.moveTo(-w / 2, 0); for (let x = -w / 2; x <= w / 2; x += 40) ctx.lineTo(x, -30 - Math.abs(Math.sin(x * 0.02)) * 60); ctx.lineTo(w / 2, 0); ctx.fill(); ctx.fillStyle = '#2a5a9a'; ctx.fillRect(-w / 2, 0, w, h / 2);
      const bx = Math.sin(t) * 20; ctx.save(); ctx.translate(bx, 40); ctx.fillStyle = '#8a8e98'; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(50, 0); ctx.lineTo(40, 16); ctx.lineTo(-40, 16); ctx.fill(); ctx.fillRect(-14, -24, 28, 24); ctx.fillStyle = '#d52b1e'; ctx.fillRect(-2, -50, 22, 8); ctx.fillStyle = '#f9e300'; ctx.fillRect(-2, -42, 22, 8); ctx.fillStyle = '#007934'; ctx.fillRect(-2, -34, 22, 8); ctx.fillStyle = '#333'; ctx.fillRect(-3, -50, 2, 30); ctx.restore(); },
    caspian: (ctx, t, w, h) => { ctx.fillStyle = '#d8c89a'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#3a7ab8'; ctx.beginPath(); ctx.moveTo(-40, -h / 2 + 20); ctx.bezierCurveTo(40, -h / 2 + 40, 60, -20, 30, 20); ctx.bezierCurveTo(10, 60, 50, h / 2 - 30, -10, h / 2 - 20); ctx.bezierCurveTo(-70, h / 2 - 40, -50, 20, -70, -10); ctx.bezierCurveTo(-90, -60, -70, -h / 2 + 30, -40, -h / 2 + 20); ctx.fill(); text(ctx, 'CASPIO', 0, 0, { size: 30, color: '#ffffff', ow: 3 }); ctx.strokeStyle = C.red; ctx.lineWidth = 5; ctx.strokeRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24); text(ctx, 'CERRADO', 0, h / 2 - 34, { size: 26, color: C.red }); },
    vienna: (ctx, t, w, h) => { sky(ctx, w, h); ground(ctx, w, h, h / 2 - 60, '#6a9a4a'); const cx = 0, cy = -10, R = Math.min(w, h) * 0.36; ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.15); ctx.strokeStyle = '#8a2a2a'; ctx.lineWidth = 5; circ(ctx, 0, 0, R); ctx.stroke(); for (let k = 0; k < 15; k++) { ctx.rotate(TAU / 15); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, 0); ctx.lineWidth = 2; ctx.stroke(); } ctx.restore();
      for (let k = 0; k < 15; k++) { const a = k / 15 * TAU + t * 0.15; rr(ctx, cx + Math.cos(a) * R - 12, cy + Math.sin(a) * R, 24, 16, 3); ctx.fillStyle = '#c83a3a'; ctx.fill(); } ctx.fillStyle = '#8a2a2a'; ctx.beginPath(); ctx.moveTo(-30, h / 2 - 60); ctx.lineTo(0, cy); ctx.lineTo(30, h / 2 - 60); ctx.fill(); },
    everest: (ctx, t, w, h) => { sky(ctx, w, h, '#2a6ad8', '#c8e0f8'); ctx.fillStyle = '#7a7a88'; ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); ctx.lineTo(0, -h / 2 + 30); ctx.lineTo(w / 2, h / 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(0, -h / 2 + 30); ctx.lineTo(70, -40); ctx.lineTo(20, -20); ctx.lineTo(-20, -30); ctx.fill(); text(ctx, '8.849 M', 0, h / 2 - 30, { size: 30, color: '#ffffff', ow: 4 }); },
    coffee: (ctx, t, w, h) => { ctx.fillStyle = '#f4e8d8'; ctx.fillRect(-w / 2, -h / 2, w, h); rr(ctx, -70, -30, 140, 110, 20); ctx.fillStyle = '#ffffff'; ctx.fill(); ink(ctx, 4); ell(ctx, 0, -30, 70, 16); ctx.fillStyle = '#5a3418'; ctx.fill(); ink(ctx, 3); ctx.beginPath(); ctx.arc(80, 20, 26, -1.2, 1.2); ink(ctx, 10); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-30 + k * 30, -60); ctx.quadraticCurveTo(-20 + k * 30 + Math.sin(t * 3 + k) * 10, -90, -30 + k * 30, -120); ink(ctx, 4, 'rgba(120,100,90,.5)'); } },
    tokyo: (ctx, t, w, h) => { sky(ctx, w, h, '#f0a0b0', '#fde0d0'); ctx.fillStyle = '#2a5a9a'; ctx.fillRect(-w / 2, h / 2 - 70, w, 70); drawCastle2D(ctx, 0, h / 2 - 70, 1.15, '#ffffff', '#3a6ad8'); for (let i = 0; i < 30; i++) { const r = rng(i); circ(ctx, -w / 2 + r() * w, h / 2 - 76 + r() * 10, 5); ctx.fillStyle = ['#e84a5a', '#2a2a3a', '#4a8ad8'][i % 3]; ctx.fill(); } },
    castles: (ctx, t, w, h) => { sky(ctx, w, h); ground(ctx, w, h, h / 2 - 50, '#6a9a4a'); drawCastle2D(ctx, -w / 4, h / 2 - 50, 0.75, '#f2d8d0', '#3d63c8'); drawCastle2D(ctx, w / 4, h / 2 - 50, 1.25, '#ffffff', '#3a6ad8');
      text(ctx, 'CALIFORNIA', -w / 4, h / 2 - 22, { size: 22, color: '#ffffff', ow: 3 }); text(ctx, 'TOKIO', w / 4, h / 2 - 22, { size: 22, color: '#ffffff', ow: 3 }); },
    paris: (ctx, t, w, h) => { sky(ctx, w, h, '#6aa0e0', '#e8f0fa'); ground(ctx, w, h, h / 2 - 50, '#7aa04a'); drawCastle2D(ctx, 40, h / 2 - 50, 1.05, '#f4d8e0', '#4a6ad0'); ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-w / 2 + 40, h / 2 - 50); ctx.lineTo(-w / 2 + 80, -h / 2 + 40); ctx.lineTo(-w / 2 + 120, h / 2 - 50); ctx.moveTo(-w / 2 + 55, 0); ctx.lineTo(-w / 2 + 105, 0); ctx.stroke(); },
    shanghai: (ctx, t, w, h) => { sky(ctx, w, h, '#4a7ad0', '#d8e8f8'); ground(ctx, w, h, h / 2 - 50, '#6a9a4a'); drawCastle2D(ctx, 0, h / 2 - 50, 1.5, '#ffffff', '#2a5ac8'); text(ctx, '≈ 60 M', w / 2 - 70, -h / 2 + 40, { size: 30, color: C.navy }); },
    puppet: (ctx, t, w, h) => { ctx.fillStyle = '#f4e4c8'; ctx.fillRect(-w / 2, -h / 2, w, h); const nose = 30 + (t % 3 > 2.2 ? 30 : 0); ctx.save(); ctx.translate(-10, 0); circ(ctx, 0, -40, 50); ctx.fillStyle = '#e8b888'; ctx.fill(); ink(ctx, 4); ctx.beginPath(); ctx.moveTo(40, -40); ctx.lineTo(40 + nose + 40, -36); ctx.lineTo(40, -30); ctx.fillStyle = '#d8a070'; ctx.fill(); ink(ctx, 3);
      circ(ctx, 14, -52, 7); ctx.fillStyle = C.ink; ctx.fill(); rr(ctx, -46, -110, 92, 30, 8); ctx.fillStyle = '#c83a3a'; ctx.fill(); ink(ctx, 3); rr(ctx, -40, 10, 80, 100, 14); ctx.fillStyle = '#3a6ac8'; ctx.fill(); ink(ctx, 4); ctx.restore(); },
    moose: (ctx, t, w, h) => { sky(ctx, w, h, '#7ab0e0', '#e0f0fa'); ground(ctx, w, h, h / 2 - 50, '#4a7a3a'); ctx.save(); ctx.translate(0, h / 2 - 50); ctx.fillStyle = '#6a4a2a'; ell(ctx, 0, -110, 110, 60); ctx.fill(); for (const x of [-70, -40, 40, 70]) ctx.fillRect(x - 8, -70, 16, 70); ctx.save(); ctx.translate(110, -150); ell(ctx, 30, 20, 50, 30); ctx.fill(); ctx.fillStyle = '#c8a070'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(0, -30, 60, 20, s * 0.3, 0, TAU); ctx.fill(); } ctx.restore(); ctx.restore(); },
    sheep: (ctx, t, w, h) => { sky(ctx, w, h, '#7ab0e0', '#e0f0fa'); ground(ctx, w, h, h / 2 - 60, '#5a9a3a'); ctx.save(); ctx.translate(0, h / 2 - 70); for (let k = 0; k < 9; k++) { circ(ctx, -60 + (k % 5) * 30, -60 - Math.floor(k / 5) * 24, 32); ctx.fillStyle = '#f8f8f4'; ctx.fill(); } ell(ctx, 80, -70, 26, 34); ctx.fillStyle = '#2a2a30'; ctx.fill(); for (const x of [-50, -10, 30]) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(x, -30, 10, 34); } ctx.restore(); },
    southern: (ctx, t, w, h) => { ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#04081a'], [1, '#1a2048']]); ctx.fillRect(-w / 2, -h / 2, w, h); const r = rng(5); for (let i = 0; i < 90; i++) { circ(ctx, (r() - 0.5) * w, (r() - 0.5) * h, r() * 1.6 + 0.3); ctx.fillStyle = '#fff'; ctx.fill(); }
      for (const [x, y, s] of [[0, -70, 9], [0, 60, 10], [-60, -5, 8], [55, 10, 7], [25, 30, 4]]) { K.star(ctx, x, y, s * 1.4, s * 0.6, 5); ctx.fillStyle = '#ffffff'; ctx.fill(); } text(ctx, 'CRUZ DEL SUR', 0, h / 2 - 28, { size: 26, color: '#ffd23f' }); },
    neuschwanstein: (ctx, t, w, h) => { sky(ctx, w, h); ctx.fillStyle = '#4a7a3a'; ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); ctx.lineTo(-w / 2, 40); ctx.quadraticCurveTo(0, -10, w / 2, 50); ctx.lineTo(w / 2, h / 2); ctx.fill(); ctx.save(); ctx.translate(0, 30); ctx.fillStyle = '#f0ece4'; ctx.fillRect(-80, -100, 160, 100); ctx.fillRect(-30, -190, 40, 120); ctx.fillRect(40, -150, 30, 80); ctx.fillStyle = '#4a6a9a'; for (const [x, y, ww] of [[-10, -190, 44], [55, -150, 34], [-80, -100, 30], [80, -100, 30]]) { ctx.beginPath(); ctx.moveTo(x - ww / 2, y); ctx.lineTo(x, y - ww * 1.3); ctx.lineTo(x + ww / 2, y); ctx.fill(); } ctx.restore(); },
    efteling: (ctx, t, w, h) => { ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#2a5a2a'], [1, '#7aa04a']]); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.save(); ctx.translate(0, h / 2 - 20); rr(ctx, -50, -150, 100, 150, 30); ctx.fillStyle = '#e8d8b0'; ctx.fill(); ink(ctx, 4); circ(ctx, 0, -170, 50); ctx.fillStyle = '#f0c8a0'; ctx.fill(); ink(ctx, 4); const mo = Math.abs(Math.sin(t * 4)); ell(ctx, 0, -150, 26, 10 + 14 * mo); ctx.fillStyle = '#2a1a1a'; ctx.fill(); ink(ctx, 3);
      for (const sx of [-1, 1]) { circ(ctx, sx * 18, -182, 7); ctx.fillStyle = C.ink; ctx.fill(); } rr(ctx, -50, -228, 100, 24, 8); ctx.fillStyle = '#c83a3a'; ctx.fill(); ink(ctx, 3); ctx.restore(); if ((t % 2) < 1.2) { ctx.save(); ctx.translate(90, -60); K.slab(ctx, () => rr(ctx, -80, -26, 160, 52, 26), '#ffffff', { depth: 3, box: [-80, -26, 160, 52] }); text(ctx, '¡PAPEL AQUÍ!', 0, 1, { size: 20, color: C.navy }); ctx.restore(); } },
    tea: (ctx, t, w, h) => { ctx.fillStyle = '#e8dcc8'; ctx.fillRect(-w / 2, -h / 2, w, h); rr(ctx, -60, -20, 120, 80, 18); ctx.fillStyle = '#ffffff'; ctx.fill(); ink(ctx, 4); ell(ctx, 0, -20, 60, 14); ctx.fillStyle = '#a8662a'; ctx.fill(); ink(ctx, 3); ctx.beginPath(); ctx.arc(70, 18, 20, -1.2, 1.2); ink(ctx, 9); ell(ctx, 0, 66, 110, 18); ctx.fillStyle = '#f4f4f4'; ctx.fill(); ink(ctx, 3); text(ctx, '3:00 AM', 0, -h / 2 + 34, { size: 28, color: C.navy }); },
    clover: (ctx, t, w, h) => { ctx.fillStyle = '#7ab04a'; ctx.fillRect(-w / 2, -h / 2, w, h); for (let k = 0; k < 3; k++) { ctx.save(); ctx.rotate(k * TAU / 3 - Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, -50, 34, 48, 0, 0, TAU); ctx.fillStyle = '#2a8a3a'; ctx.fill(); ink(ctx, 3); ctx.restore(); } ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, 60, 0, 110); ink(ctx, 8, '#2a6a2a'); ctx.save(); ctx.rotate(Math.PI / 2 + 0.3); ctx.globalAlpha = 0.5; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.ellipse(0, -50, 34, 48, 0, 0, TAU); ink(ctx, 4, C.red); ctx.restore(); text(ctx, '3/4', w / 2 - 50, -h / 2 + 34, { size: 30, color: C.red, ow: 3 }); },
    malbork: (ctx, t, w, h) => { sky(ctx, w, h); ctx.fillStyle = '#3a6a9a'; ctx.fillRect(-w / 2, h / 2 - 50, w, 50); ctx.fillStyle = '#a8483a'; ctx.fillRect(-w / 2 + 20, -40, w - 40, h / 2 - 10); for (let x = -w / 2 + 30; x < w / 2 - 20; x += 60) { ctx.fillRect(x, -110, 36, 80); ctx.fillStyle = '#5a3a3a'; ctx.beginPath(); ctx.moveTo(x - 4, -110); ctx.lineTo(x + 18, -150); ctx.lineTo(x + 40, -110); ctx.fill(); ctx.fillStyle = '#a8483a'; } },
    train: (ctx, t, w, h) => { sky(ctx, w, h, '#a0c8f0', '#f0f4fa'); ground(ctx, w, h, h / 2 - 50, '#8a9a6a'); ctx.save(); ctx.translate(-w / 2 + ((t * 120) % (w + 300)) - 150, h / 2 - 60); rr(ctx, -120, -70, 160, 60, 10); ctx.fillStyle = '#c83a3a'; ctx.fill(); ink(ctx, 4); ctx.fillRect(10, -110, 26, 40); for (const x of [-90, -40, 10]) { circ(ctx, x, -6, 16); ctx.fillStyle = '#2a2a30'; ctx.fill(); } ctx.restore(); ctx.strokeStyle = C.red; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-w / 2 + 30, -h / 2 + 30); ctx.lineTo(w / 2 - 30, h / 2 - 30); ctx.stroke(); text(ctx, 'ISLANDIA: 0 TRENES', 0, -h / 2 + 30, { size: 24, color: C.navy }); },
    slicer: (ctx, t, w, h) => { ctx.fillStyle = '#f4e8c8'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.save(); ctx.rotate(-0.4); rr(ctx, -30, -100, 60, 150, 20); ctx.fillStyle = '#c8ccd6'; ctx.fill(); ink(ctx, 4); rr(ctx, -16, -50, 32, 10, 4); ctx.fillStyle = '#4a4e58'; ctx.fill(); rr(ctx, -12, 50, 24, 90, 10); ctx.fillStyle = '#8a5a2a'; ctx.fill(); ink(ctx, 4); ctx.restore(); ctx.save(); ctx.translate(80, 60); ctx.fillStyle = '#f0c840'; ctx.beginPath(); ctx.moveTo(-60, 30); ctx.lineTo(60, 30); ctx.lineTo(40, -30); ctx.lineTo(-40, -30); ctx.fill(); ink(ctx, 3); ctx.restore(); text(ctx, '1925', -w / 2 + 60, -h / 2 + 34, { size: 30, color: C.navy }); },
    santa: (ctx, t, w, h) => { ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#1a2a5a'], [1, '#6a8ac0']]); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#ffffff'; ctx.fillRect(-w / 2, h / 2 - 60, w, 60); ctx.save(); ctx.translate(-40, h / 2 - 60); ctx.fillStyle = '#8a5a3a'; ell(ctx, 0, -60, 70, 36); ctx.fill(); for (const x of [-50, -20, 20, 50]) ctx.fillRect(x - 6, -30, 12, 30); ctx.save(); ctx.translate(70, -90); ell(ctx, 10, 0, 30, 22); ctx.fill(); ctx.strokeStyle = '#c8a070'; ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(s * 30, -60); ctx.lineTo(s * 50, -50); ctx.stroke(); } circ(ctx, 36, 2, 8); ctx.fillStyle = '#e83a3a'; ctx.fill(); ctx.restore(); ctx.restore(); text(ctx, 'ROVANIEMI', 0, -h / 2 + 34, { size: 28, color: '#ffffff', ow: 3 }); },
    sunflower: (ctx, t, w, h) => { ctx.fillStyle = '#4a8ad8'; ctx.fillRect(-w / 2, -h / 2, w, h / 2); ctx.fillStyle = '#e8c83a'; ctx.fillRect(-w / 2, 0, w, h / 2); for (let i = 0; i < 6; i++) { const x = -w / 2 + 50 + i * (w - 100) / 5, y = -10 + (i % 2) * 30; ctx.fillStyle = '#ffc820'; for (let k = 0; k < 12; k++) { ctx.save(); ctx.translate(x, y); ctx.rotate(k * TAU / 12 + t * 0.2); ctx.beginPath(); ctx.ellipse(0, -24, 8, 16, 0, 0, TAU); ctx.fill(); ctx.restore(); } circ(ctx, x, y, 14); ctx.fillStyle = '#5a3a1a'; ctx.fill(); } },
    fries: (ctx, t, w, h) => { ctx.fillStyle = '#f4e8d8'; ctx.fillRect(-w / 2, -h / 2, w, h); for (let k = 0; k < 9; k++) { ctx.save(); ctx.translate(-50 + k * 12, -20); ctx.rotate((k - 4) * 0.06); rr(ctx, -6, -80, 12, 100, 4); ctx.fillStyle = '#f0c040'; ctx.fill(); ink(ctx, 2); ctx.restore(); } ctx.beginPath(); ctx.moveTo(-70, 0); ctx.lineTo(70, 0); ctx.lineTo(50, 110); ctx.lineTo(-50, 110); ctx.closePath(); ctx.fillStyle = '#c83a3a'; ctx.fill(); ink(ctx, 4); },
    choco: (ctx, t, w, h) => { ctx.fillStyle = '#f4e4d0'; ctx.fillRect(-w / 2, -h / 2, w, h); rr(ctx, -110, -60, 220, 120, 10); ctx.fillStyle = '#5a3018'; ctx.fill(); ink(ctx, 4); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { rr(ctx, -100 + i * 52, -50 + j * 54, 44, 46, 6); ctx.fillStyle = '#6a3a20'; ctx.fill(); } },
    bricks: (ctx, t, w, h) => { ctx.fillStyle = '#f4f0e8'; ctx.fillRect(-w / 2, -h / 2, w, h); const cols = ['#e8323c', '#2a6ad8', '#f0c020', '#2a9a4a']; let k = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 3 - (j % 2); i++) { const x = -90 + i * 60 + (j % 2) * 30, y = 60 - j * 40; rr(ctx, x, y, 58, 38, 4); ctx.fillStyle = cols[k++ % 4]; ctx.fill(); ink(ctx, 3); for (const sx of [12, 36]) { rr(ctx, x + sx, y - 8, 12, 8, 3); ctx.fill(); ink(ctx, 2); } } },
    flatbox: (ctx, t, w, h) => { ctx.fillStyle = '#e8eef6'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.save(); ctx.transform(1, 0, -0.3, 1, 0, 0); rr(ctx, -110, -40, 220, 90, 6); ctx.fillStyle = '#c8a070'; ctx.fill(); ink(ctx, 4); ctx.restore(); ctx.save(); ctx.translate(80, -70); ctx.rotate(0.6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 60); ctx.lineTo(24, 60); ink(ctx, 8, '#6a707a'); ctx.restore(); text(ctx, 'INSTRUCCIONES', 0, 90, { size: 22, color: C.navy }); },
    fjord: (ctx, t, w, h) => { sky(ctx, w, h, '#6aa0e0', '#d8e8f8'); ctx.fillStyle = '#4a5a6a'; ctx.beginPath(); ctx.moveTo(-w / 2, -40); ctx.lineTo(-60, -h / 2 + 30); ctx.lineTo(-30, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(w / 2, -60); ctx.lineTo(60, -h / 2 + 40); ctx.lineTo(30, h / 2); ctx.lineTo(w / 2, h / 2); ctx.fill(); ctx.fillStyle = '#2a5a8a'; ctx.beginPath(); ctx.moveTo(-30, h / 2); ctx.lineTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(30, h / 2); ctx.fill(); drawCastle2D(ctx, 0, 70, 0.3, '#f2d8d0', '#3d63c8'); },
    geyser: (ctx, t, w, h) => { sky(ctx, w, h); ground(ctx, w, h, h / 2 - 60, '#6a6a5a'); const g = Math.abs(Math.sin(t * 1.4)); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(-20, h / 2 - 60); ctx.quadraticCurveTo(-40, -40 * g, -10 * g, -h / 2 + 60 + (1 - g) * 160); ctx.quadraticCurveTo(30, -40 * g, 20, h / 2 - 60); ctx.fill(); drawCastle2D(ctx, 0, -h / 2 + 80 + (1 - g) * 160, 0.25 + 0.05 * g, '#f2d8d0', '#3d63c8'); },
    lakes: (ctx, t, w, h) => { ctx.fillStyle = '#3a6a3a'; ctx.fillRect(-w / 2, -h / 2, w, h); const r = rng(8); for (let i = 0; i < 22; i++) { ell(ctx, (r() - 0.5) * w, (r() - 0.5) * h, 14 + r() * 36, 8 + r() * 20); ctx.fillStyle = '#4a8ac8'; ctx.fill(); } text(ctx, '≈ 188.000 LAGOS', 0, h / 2 - 28, { size: 24, color: '#ffffff', ow: 3 }); },
    meatballs: (ctx, t, w, h) => { ctx.fillStyle = '#f4ece0'; ctx.fillRect(-w / 2, -h / 2, w, h); ell(ctx, 0, 30, 150, 50); ctx.fillStyle = '#ffffff'; ctx.fill(); ink(ctx, 4); const r = rng(2); for (let i = 0; i < 7; i++) { circ(ctx, -80 + i * 26 + r() * 6, 14 - (i % 2) * 10, 22); ctx.fillStyle = '#8a4a2a'; ctx.fill(); ink(ctx, 3); } circ(ctx, 90, 30, 24); ctx.fillStyle = '#c8203a'; ctx.fill(); ink(ctx, 3); },
    skane: (ctx, t, w, h) => { ctx.fillStyle = '#3a6aa0'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#8aaa6a'; ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(-60, -h / 2); ctx.lineTo(-90, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-10, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, h / 2); ctx.lineTo(10, 40); ctx.lineTo(30, -20); ctx.fill(); ctx.fillStyle = '#e8c83a'; ctx.beginPath(); ctx.moveTo(10, 40); ctx.lineTo(30, -20); ctx.lineTo(w / 2, -20); ctx.lineTo(w / 2, h / 2); ctx.lineTo(60, h / 2); ctx.fill(); text(ctx, 'ESCANIA', 140, 60, { size: 28, color: C.navy, ow: 3 }); text(ctx, '1658', 140, 100, { size: 26, color: C.red, ow: 3 }); },
    tivoli: (ctx, t, w, h) => { ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#0a1030'], [1, '#3a2a5a']]); ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#f2ece0'; ctx.fillRect(-120, -20, 240, 90); for (const x of [-80, 0, 80]) { ctx.fillStyle = '#d8a040'; ctx.beginPath(); ctx.moveTo(x - 24, -20); ctx.quadraticCurveTo(x - 30, -60, x, -90); ctx.quadraticCurveTo(x + 30, -60, x + 24, -20); ctx.fill(); }
      for (let i = 0; i < 40; i++) { const x = -w / 2 + i * w / 40, y = -h / 2 + 50 + Math.sin(i / 40 * Math.PI) * 30; circ(ctx, x, y, 4); ctx.fillStyle = (i + Math.floor(t * 4)) % 3 ? '#ffe6a0' : '#ff9ab0'; ctx.fill(); } text(ctx, 'TIVOLI · 1843', 0, h / 2 - 30, { size: 30, color: '#ffe8b0', ow: 3 }); },
    grona: (ctx, t, w, h) => { sky(ctx, w, h, '#6aa0e0', '#e8f0fa'); ctx.fillStyle = '#3a6aa0'; ctx.fillRect(-w / 2, h / 2 - 50, w, 50); ctx.fillStyle = '#c8b090'; ctx.fillRect(-w / 2 + 40, -10, w - 80, h / 2 - 40); ctx.strokeStyle = '#e8e8f0'; ctx.lineWidth = 5; ctx.beginPath(); for (let x = -w / 2 + 40; x < w / 2 - 40; x += 10) ctx.lineTo(x, -40 - Math.abs(Math.sin(x * 0.03)) * 80); ctx.stroke(); text(ctx, 'GRÖNA LUND · 1883', 0, h / 2 - 25, { size: 26, color: '#ffffff', ow: 3 }); },
    bakken: (ctx, t, w, h) => { ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [[0, '#4a8a3a'], [1, '#2a5a2a']]); ctx.fillRect(-w / 2, -h / 2, w, h); for (let i = 0; i < 14; i++) { const r = rng(i); ctx.fillStyle = i % 2 ? '#2a6a2a' : '#3a7a3a'; circ(ctx, -w / 2 + r() * w, -h / 2 + r() * 120, 50 + r() * 40); ctx.fill(); }
      ctx.save(); ctx.translate(0, h / 2 - 20); ctx.fillStyle = '#f4e8d0'; ctx.fillRect(-120, -140, 30, 140); ctx.fillRect(90, -140, 30, 140); rr(ctx, -130, -190, 260, 60, 12); ctx.fillStyle = '#c83a3a'; ctx.fill(); ink(ctx, 4); text(ctx, 'BAKKEN', 0, -160, { size: 36, color: '#ffffff' }); ctx.restore();
      for (let i = 0; i < 18; i++) { const x = -w / 2 + 20 + i * (w - 40) / 17; circ(ctx, x, -40 + Math.sin(i / 17 * Math.PI) * 20, 5); ctx.fillStyle = '#ffe6a0'; ctx.fill(); } text(ctx, '1583', w / 2 - 60, -h / 2 + 34, { size: 32, color: '#ffd23f', ow: 4 }); },
    mermaid: (ctx, t, w, h) => { sky(ctx, w, h, '#8ab8e0', '#e0ecf6'); ctx.fillStyle = '#3a6a9a'; ctx.fillRect(-w / 2, h / 2 - 70, w, 70); ctx.fillStyle = '#7a7a7a'; ell(ctx, 0, h / 2 - 70, 90, 30); ctx.fill(); ctx.save(); ctx.translate(0, h / 2 - 90); ctx.fillStyle = '#4a7a6a'; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-60, -60, -10, -90); ctx.quadraticCurveTo(10, -60, 40, -10); ctx.quadraticCurveTo(60, 0, 70, 10); ctx.lineTo(-40, 0); ctx.fill(); circ(ctx, -10, -110, 20); ctx.fill(); ctx.restore(); text(ctx, '1837', w / 2 - 60, -h / 2 + 34, { size: 30, color: C.navy }); },
    notebook: (ctx, t, w, h) => { ctx.fillStyle = '#f4ecd8'; ctx.fillRect(-w / 2, -h / 2, w, h); for (let k = 0; k < 8; k++) { ctx.fillStyle = 'rgba(80,120,200,.18)'; ctx.fillRect(-w / 2 + 30, -h / 2 + 50 + k * 34, w - 60, 2); } ctx.font = 'italic 700 30px Georgia'; ctx.fillStyle = '#1a2a6a'; ctx.textAlign = 'left';
      const L = ['• bancos', '• jardines', '• luces', '• comida', '• ¡limpio!']; const n = Math.min(L.length, Math.floor((t % 6) / 0.6) + 1); L.slice(0, n).forEach((s, i) => ctx.fillText(s, -w / 2 + 40, -h / 2 + 46 + i * 34)); text(ctx, 'TIVOLI · 1951', 0, h / 2 - 28, { size: 26, color: C.red }); },
    crowd55: (ctx, t, w, h) => R3.photo55(ctx, t, w, h),
    heels: (ctx, t, w, h) => { oldPhoto55(ctx, t, w, h, { date: false }); ctx.save(); ctx.fillStyle = 'rgba(20,14,8,.6)'; ctx.fillRect(-w / 2, h / 2 - 100, w, 100); for (const x of [-80, 40]) { ctx.save(); ctx.translate(x, h / 2 - 40); ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.lineTo(36, -20); ctx.lineTo(-10, -20); ctx.fill(); ctx.fillRect(28, 0, 6, 26); ctx.restore(); } text(ctx, 'ASFALTO BLANDO', 0, -h / 2 + 30, { size: 28, color: '#f4e8c8', ow: 3 }); ctx.restore(); },
    ladder: (ctx, t, w, h) => { oldPhoto55(ctx, t, w, h, { date: false }); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-60, h / 2); ctx.lineTo(-20, -h / 2 + 30); ctx.moveTo(10, h / 2); ctx.lineTo(50, -h / 2 + 30); for (let k = 0; k < 7; k++) { const y = h / 2 - 30 - k * 40, x = -60 + (h / 2 - y) * 40 / (h - 30); ctx.moveTo(x, y); ctx.lineTo(x + 70, y); } ctx.stroke(); ctx.fillStyle = '#5a4a38'; ctx.fillRect(-w / 2, -20, w, 14); text(ctx, '$', 90, -60, { size: 60, color: '#2a6a2a', ow: 4 }); },
  };
  function drawCastle2D(ctx, x, y, s, wall, roof) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = wall; ctx.fillRect(-70, -60, 140, 60); ctx.fillRect(-36, -110, 72, 50); ctx.fillRect(-12, -150, 24, 40);
    for (const [tx, th] of [[-70, 80], [70, 80], [-44, 120], [44, 120], [0, 160]]) { ctx.fillStyle = wall; ctx.fillRect(tx - 9, -th + 20, 18, th - 20); ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(tx - 13, -th + 22); ctx.lineTo(tx, -th - 22); ctx.lineTo(tx + 13, -th + 22); ctx.fill(); }
    ctx.fillStyle = '#3a3040'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-12, -24); ctx.quadraticCurveTo(0, -36, 12, -24); ctx.lineTo(12, 0); ctx.fill(); ctx.restore(); }
  const REAL = new Set(['matterhorn', 'castles', 'lakes', 'crowd55', 'heels', 'ladder']);
  Object.assign(PICS, { matterhorn: R3.matterhorn, castles: R3.castles, lakes: R3.lakes }); delete PICS._real;
  // v2: every flat picture card is replaced by a real 3D photo render (photos.mjs)
  for (const [k, f] of Object.entries(PH)) if (typeof f === 'function') { PICS[k] = f; REAL.add(k); }
  const Pic = (key, o = {}) => B.Pic({ ...o, pic: o.pic ?? ((ctx, t, w, h) => { PICS[key](ctx, t, w, h); if (!REAL.has(key)) R3.finish(ctx, w, h, { vig: 0.3, grain: 0.05, seed: key.length }); }) });

  // ======================================================================= CAKE with little flags (confession)
  const strawberry = (ctx, x, y, r) => { ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, r * 1.1); ctx.bezierCurveTo(-r * 1.2, r * 0.2, -r, -r, 0, -r * 0.8); ctx.bezierCurveTo(r, -r, r * 1.2, r * 0.2, 0, r * 1.1);
    ctx.fillStyle = rad(ctx, -r * 0.3, -r * 0.3, 1, r * 1.4, [[0, '#ff6a6a'], [0.5, '#d8182a'], [1, '#7a0812']]); ctx.fill(); ctx.fillStyle = 'rgba(255,240,180,0.8)'; for (let k = 0; k < 6; k++) ctx.fillRect(-r * 0.5 + (k % 3) * r * 0.45, -r * 0.2 + Math.floor(k / 3) * r * 0.5, 1.4, 1.4);
    ctx.fillStyle = '#3a8a2a'; ctx.beginPath(); ctx.ellipse(0, -r * 0.85, r * 0.6, r * 0.22, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.25, r * 0.15, r * 0.3, 0.4, 0, TAU); ctx.fill(); ctx.restore(); };
  const Cake = (o = {}) => E({ h: 260 * (o.s ?? 1), in: o.in ?? 'pop', ...o, onBake: (me, S, T) => { me._f = (o.flagAt !== undefined ? T(o.flagAt) : 1e9); } }, (ctx, t, me) => { ctx.scale(o.s ?? 1, o.s ?? 1); shadow(ctx, 0, 6, 150, 20, 0.45);
    // porcelain plate
    ell(ctx, 0, 0, 140, 28); ctx.fillStyle = lin(ctx, 0, -28, 0, 28, [[0, '#f8fafc'], [0.6, '#dfe5ec'], [1, '#b8c0cc']]); ctx.fill(); ell(ctx, 0, -3, 112, 20); ctx.fillStyle = 'rgba(160,170,185,0.35)'; ctx.fill();
    // the sponge: two layers with a cream filling, soft cylinder shading
    const side = (y0, y1, stops) => { ctx.beginPath(); ctx.moveTo(-100, y0); ctx.lineTo(-100, y1); ctx.ellipse(0, y1, 100, 20, 0, Math.PI, 0, true); ctx.lineTo(100, y0); ctx.ellipse(0, y0, 100, 20, 0, 0, Math.PI, false); ctx.closePath(); ctx.fillStyle = lin(ctx, -100, 0, 100, 0, stops); ctx.fill(); };
    side(-58, -6, [[0, '#b88050'], [0.35, '#f0c890'], [0.6, '#e0b07a'], [1, '#8a5a30']]); side(-64, -54, [[0, '#d8d0c0'], [0.35, '#fffaf0'], [1, '#c8bca8']]); side(-110, -62, [[0, '#b88050'], [0.35, '#f0c890'], [0.6, '#e0b07a'], [1, '#8a5a30']]);
    const r0 = rng(4); ctx.save(); ctx.fillStyle = 'rgba(120,70,30,0.25)'; for (let k = 0; k < 120; k++) { const a = (r0() - 0.5) * Math.PI * 0.9, yy = -108 + r0() * 100; if (yy > -66 && yy < -52) continue; ctx.beginPath(); ctx.arc(Math.sin(a) * 98, yy + Math.cos(a) * 18, 0.8 + r0() * 1.4, 0, TAU); ctx.fill(); } ctx.restore();
    // white frosting top with drips
    ctx.beginPath(); ctx.ellipse(0, -110, 102, 22, 0, 0, TAU); ctx.fillStyle = rad(ctx, -30, -118, 4, 130, [[0, '#ffffff'], [1, '#e8e4dc']]); ctx.fill();
    ctx.fillStyle = '#fbf8f2'; for (let k = 0; k < 14; k++) { const a = Math.PI * (0.05 + k / 14 * 0.9), x = -Math.cos(a) * 100, y = -110 + Math.sin(a) * 21, d = 8 + r0() * 18; ctx.beginPath(); ctx.ellipse(x, y + d / 2, 6, d / 2 + 2, 0, 0, TAU); ctx.fill(); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; strawberry(ctx, Math.cos(a) * 76, -112 + Math.sin(a) * 13, 10); }
    const nf = (o.flags ?? 4) + (t >= me._f ? 1 : 0); for (let k = 0; k < nf; k++) { const x = -60 + k * 32, y = -118 - (k % 2) * 6; const drop = k === nf - 1 && t >= me._f ? clamp((t - me._f) / 0.35) : 1; ctx.save(); ctx.translate(x, y - (1 - drop) * 120);
      ctx.fillStyle = lin(ctx, -1.5, 0, 1.5, 0, [[0, '#f4e2bc'], [1, '#b89058']]); ctx.fillRect(-1.5, -70, 3, 70); dannebrog(ctx, 1.5, -70, 46, 30, 2, t + k); ctx.restore(); } });

  /** a little sign on a stake ("Gracias, Tivoli. 1951.") */
  const ThanksSign = (o = {}) => E({ h: 200 * (o.s ?? 1), in: o.in ?? 'rise', ...o }, (ctx, t) => { ctx.scale(o.s ?? 1, o.s ?? 1); ctx.fillStyle = '#7a5a3a'; ctx.fillRect(-5, -110, 10, 110); K.slab(ctx, () => rr(ctx, -110, -170, 220, 70, 10), '#fff6e0', { depth: 5, side: '#8a6a3a', box: [-110, -170, 220, 70] });
    ctx.font = 'italic 700 26px Georgia'; ctx.fillStyle = '#1a2a6a'; ctx.textAlign = 'center'; ctx.fillText('Gracias, Tivoli.', 0, -140); ctx.fillText('1951', 0, -112); });

  return { gato: drawCat, gato_flat: gato, Gato, cart, GolfCart, popcorn, Popcorn, note, Note, pick, Pick, UVLamp, skyPhone, SkyPhone, oldPhoto55, Train, Anchor, RCBoard, Visitors, flagRect, FlagPole, CrossShape, PICS, Pic, Cake, ThanksSign, drawCastle2D, dannebrog };
}
