// cat.mjs — the park's night-shift cat, painted "expensive": soft volumetric shading (key light from the upper left, bounce from
// below), fur texture strokes clipped to each body part, soft blurred tabby stripes, almond eyes with a gradient iris, slit
// pupil, eyeliner rim and specular highlights, a small pink nose and a SMALL mouth (talking only opens it a little).
// Keeps the character: orange tabby, one folded ear (screen right). Origin = ground under the cat; sitting height ≈ 330 px.
// drawCat(ctx, t, o, talk) — o: { s, flip, state: 'sit'|'sleep'|'yawn'|'stretch', t0, oneEye, lid, tilt, prop }
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const COL = { base: '#d98a3c', light: '#f4c98e', cream: '#fbe6c6', dark: '#a65a22', deep: '#6e3410', stripe: 'rgba(110,52,16,', nose: '#d9838a', noseD: '#a85660' };

function ellP(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); }
function radial(ctx, x, y, r, stops) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); for (const [o, c] of stops) g.addColorStop(o, c); return g; }
function linear(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) g.addColorStop(o, c); return g; }

/** fill the current path as a lit fur volume: body colour lit from upper left, dark lower right edge, rim light */
function volume(ctx, cx, cy, r, o = {}) { const lx = cx - r * 0.35, ly = cy - r * 0.45;
  ctx.fillStyle = radial(ctx, lx, ly, r * 1.55, [[0, o.hi ?? COL.light], [0.45, o.mid ?? COL.base], [1, o.lo ?? COL.dark]]); ctx.fill(); }
/** short fur strokes inside the current clip: n strokes in the box, direction from dir(x, y) */
function fur(ctx, r, box, n, dir, o = {}) { const [x0, y0, w, h] = box; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h, a = dir(x, y) + (r() - 0.5) * 0.5, L = (o.len ?? 9) * (0.6 + r() * 0.8);
    const lt = r(); ctx.strokeStyle = lt < 0.5 ? `rgba(255,236,200,${(o.a ?? 0.22) * (0.5 + r())})` : `rgba(90,40,10,${(o.a ?? 0.22) * (0.4 + r())})`;
    ctx.lineWidth = (o.w ?? 1.6) * (0.6 + r() * 0.7); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + (r() - 0.5) * 2, y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); ctx.stroke(); } }
/** a soft tabby stripe (blurred band) along a quadratic curve */
function stripe(ctx, p0, c, p1, w, a = 0.55) { ctx.save(); ctx.filter = `blur(${Math.max(1.5, w * 0.35)}px)`; ctx.strokeStyle = COL.stripe + a + ')'; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(...p0); ctx.quadraticCurveTo(...c, ...p1); ctx.stroke(); ctx.restore(); }
/** a body part: path builder → lit volume + stripes + fur, then a soft occlusion edge */
function part(ctx, path, cx, cy, r, seed, o = {}) { ctx.save(); path(); if (o.cyl) { ctx.fillStyle = linear(ctx, o.cyl[0], 0, o.cyl[1], 0, [[0, '#b87a44'], [0.3, COL.cream], [0.55, COL.light], [1, '#9a5a28']]); ctx.fill(); } else volume(ctx, cx, cy, r, o); ctx.clip();
  if (o.stripes) o.stripes(ctx); const R = rng(seed); fur(ctx, R, [cx - r * 1.2, cy - r * 1.2, r * 2.4, r * 2.4], o.n ?? Math.round(r * 2.2), o.dir ?? (() => Math.PI / 2), o.fur);
  // soft inner edge darkening (ambient occlusion) and a faint warm rim on the light side
  path(); ctx.lineWidth = o.edge ?? 7; ctx.strokeStyle = 'rgba(70,30,8,0.28)'; ctx.filter = 'blur(4px)'; ctx.stroke(); ctx.filter = 'none';
  ctx.restore(); }
function contact(ctx, w, h, a = 0.42) { ctx.save(); ctx.filter = 'blur(10px)'; ellP(ctx, 0, 2, w, h); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fill(); ctx.filter = 'blur(3px)'; ellP(ctx, 0, 0, w * 0.7, h * 0.45); ctx.fillStyle = `rgba(0,0,0,${a * 0.6})`; ctx.fill(); ctx.restore(); }

/** an almond eye: open 0..1 (lids), look offset */
function eye(ctx, ex, ey, sx, open, t, o = {}) { const w = 17, h = 12 * open; if (open < 0.08) { // closed: a soft curved lash line
    ctx.beginPath(); ctx.moveTo(ex - w, ey); ctx.quadraticCurveTo(ex, ey + 7, ex + w, ey - 1); ctx.strokeStyle = 'rgba(50,22,8,0.9)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke(); return; }
  const almond = () => { ctx.beginPath(); ctx.moveTo(ex - w, ey + sx * 0); ctx.bezierCurveTo(ex - w * 0.5, ey - h * 1.25, ex + w * 0.5, ey - h * 1.3, ex + w, ey - 2); ctx.bezierCurveTo(ex + w * 0.5, ey + h * 1.05, ex - w * 0.5, ey + h * 1.05, ex - w, ey); ctx.closePath(); };
  // socket shading
  ctx.save(); ellP(ctx, ex, ey - 1, w + 7, 12 + 6); ctx.fillStyle = 'rgba(80,36,10,0.18)'; ctx.filter = 'blur(4px)'; ctx.fill(); ctx.restore();
  ctx.save(); almond(); ctx.clip();
  ctx.fillStyle = radial(ctx, ex + 1, ey + 1, 16, [[0, '#f2f28a'], [0.45, '#c9d65a'], [0.8, '#8aa236'], [1, '#56701e']]); ctx.fillRect(ex - w - 2, ey - 16, w * 2 + 4, 32);
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 4, ey + Math.sin(a) * 4); ctx.lineTo(ex + Math.cos(a) * 15, ey + Math.sin(a) * 15); ctx.strokeStyle = 'rgba(90,110,20,0.25)'; ctx.lineWidth = 1; ctx.stroke(); }
  const pw = 3.2 + (o.dilate ?? 0) * 4; ellP(ctx, ex + 1, ey, pw, 11); ctx.fillStyle = '#120a06'; ctx.fill();
  // upper lid shadow on the eyeball
  ctx.fillStyle = linear(ctx, 0, ey - h * 1.2, 0, ey, [[0, 'rgba(40,20,6,0.55)'], [1, 'rgba(40,20,6,0)']]); ctx.fillRect(ex - w - 2, ey - 16, w * 2 + 4, 16);
  ctx.restore();
  almond(); ctx.strokeStyle = '#2a1408'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
  // highlights
  ctx.save(); ctx.globalAlpha *= 0.95; ellP(ctx, ex - 5, ey - 4, 3.4, 2.8); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.globalAlpha *= 0.5; ellP(ctx, ex + 6, ey + 4, 1.6, 1.3); ctx.fill(); ctx.restore(); }

function head(ctx, t, o, talk, yawn, seedBase) { const r = rng(seedBase);
  // ears behind the head: the left one upright with pink inner and tufts, the right one folded forward
  ctx.save(); ctx.beginPath(); ctx.moveTo(-70, -26); ctx.quadraticCurveTo(-74, -96, -58, -112); ctx.quadraticCurveTo(-30, -84, -18, -58); ctx.closePath(); volume(ctx, -50, -70, 50); ctx.clip();
  ctx.beginPath(); ctx.moveTo(-60, -40); ctx.quadraticCurveTo(-62, -88, -55, -98); ctx.quadraticCurveTo(-36, -76, -30, -56); ctx.closePath(); ctx.fillStyle = radial(ctx, -50, -60, 40, [[0, '#f0a8a0'], [1, '#b8706a']]); ctx.fill();
  for (let k = 0; k < 16; k++) { const x = -56 + r() * 22, y = -46 - r() * 30; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6 + r() * 6, y - 10 - r() * 8); ctx.strokeStyle = 'rgba(255,245,230,0.6)'; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.moveTo(22, -60); ctx.quadraticCurveTo(66, -96, 86, -62); ctx.quadraticCurveTo(80, -40, 62, -34); ctx.closePath(); volume(ctx, 60, -66, 40, { hi: '#e8a058', mid: COL.base, lo: COL.deep }); ctx.restore();
  // head: wide cheeks, slightly narrower crown
  const H = () => { ctx.beginPath(); ctx.moveTo(0, -78); ctx.bezierCurveTo(48, -80, 78, -46, 80, -4); ctx.bezierCurveTo(82, 34, 56, 62, 0, 64); ctx.bezierCurveTo(-56, 62, -82, 34, -80, -4); ctx.bezierCurveTo(-78, -46, -48, -80, 0, -78); ctx.closePath(); };
  part(ctx, H, -6, -10, 80, seedBase + 1, { n: 260, dir: (x, y) => Math.atan2(y + 10, x) * 0.6 + (x < 0 ? Math.PI * 0.8 : Math.PI * 0.2), fur: { len: 8, a: 0.2 },
    stripes: g => { for (const k of [-1, 0, 1]) stripe(g, [k * 16, -80], [k * 14, -64], [k * 12, -46], 7, 0.5); for (const s of [-1, 1]) { stripe(g, [s * 82, -8], [s * 66, -10], [s * 56, -2], 6, 0.45); stripe(g, [s * 80, 12], [s * 66, 10], [s * 58, 16], 5, 0.4); }
      // the light muzzle and chin, the pale eyebrows
      g.save(); g.filter = 'blur(6px)'; ellP(g, 0, 32, 44, 30); g.fillStyle = 'rgba(252,236,206,0.95)'; g.fill(); ellP(g, 0, 56, 26, 12); g.fill(); for (const s of [-1, 1]) { ellP(g, s * 30, -20, 18, 6); g.fillStyle = 'rgba(252,226,180,0.5)'; g.fill(); } g.restore(); } });
  // eyes
  const blink = (t % 3.9) < 0.11; const lid = o.lid ?? 0.25; const open = (blink || yawn > 0.5) ? 0 : clamp(1 - lid * 0.7);
  for (const sx of [-1, 1]) eye(ctx, sx * 31, -6, sx, open, t);
  // whisker pads, nose, mouth (small)
  ctx.save(); for (const s of [-1, 1]) { ellP(ctx, s * 13, 28, 15, 11); ctx.fillStyle = radial(ctx, s * 12, 24, 16, [[0, '#fff6e6'], [1, 'rgba(240,214,176,0.9)']]); ctx.fill(); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { ellP(ctx, s * (8 + k * 4 + (k % 2) * 2), 24 + (k % 2) * 6, 1.1, 1.1); ctx.fillStyle = 'rgba(120,70,40,0.55)'; ctx.fill(); }
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(-8, 10); ctx.quadraticCurveTo(0, 7, 8, 10); ctx.quadraticCurveTo(7, 16, 0, 20); ctx.quadraticCurveTo(-7, 16, -8, 10); ctx.closePath();
  ctx.fillStyle = linear(ctx, 0, 8, 0, 20, [[0, '#e8a0a2'], [1, COL.noseD]]); ctx.fill(); ellP(ctx, -2, 11, 2.4, 1.3); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
  const mo = Math.max(talk * 0.9, yawn); ctx.strokeStyle = 'rgba(70,30,20,0.85)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, 25); ctx.stroke();
  if (mo > 0.05) { const ry = yawn > 0.05 ? 3 + yawn * 20 : 1.5 + mo * 5.5, rx = yawn > 0.05 ? 7 + yawn * 9 : 5 + mo * 2.5;   // small: talking opens it ≈ 7 px
    ellP(ctx, 0, 27 + ry, rx, ry); ctx.fillStyle = '#4a1418'; ctx.fill(); ellP(ctx, 0, 27 + ry * 1.5, rx * 0.6, ry * 0.45); ctx.fillStyle = '#d0707a'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-rx - 2, 26); ctx.quadraticCurveTo(-rx * 0.5, 30, 0, 25); ctx.quadraticCurveTo(rx * 0.5, 30, rx + 2, 26); ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(-8, 28); ctx.quadraticCurveTo(-4, 31, 0, 25); ctx.quadraticCurveTo(4, 31, 8, 28); ctx.stroke(); }
  // whiskers: fine, long, translucent
  ctx.lineWidth = 1.1; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(s * 22, 26 + k * 3); ctx.quadraticCurveTo(s * 70, 16 + k * 8, s * (118 - k * 6), 12 + k * 15 + Math.sin(t * 1.3 + k) * 1.5); ctx.strokeStyle = `rgba(255,252,244,${0.75 - k * 0.1})`; ctx.stroke(); }
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 26, -24); ctx.quadraticCurveTo(s * 40, -44, s * 52, -52); ctx.strokeStyle = 'rgba(255,250,240,0.55)'; ctx.stroke(); } }

function sitting(ctx, t, o, talk) { const st = o.state ?? 'sit'; const yawn = st === 'yawn' ? clamp(Math.sin(clamp((t - (o.t0 ?? 0)) / 1.4) * Math.PI)) : 0, stretch = st === 'stretch' ? Math.sin(clamp((t - (o.t0 ?? 0)) / 1.2) * Math.PI) : 0;
  contact(ctx, 140, 16);
  // tail: wraps forward around the paws on the right, tip flicking
  const tw = Math.sin(t * 1.7) * 0.5; ctx.save(); const tp = [[60, -16], [150, -8], [150 + tw * 6, -40], [128 + tw * 14, -64]];
  ctx.beginPath(); ctx.moveTo(...tp[0]); ctx.bezierCurveTo(...tp[1], ...tp[2], ...tp[3]); ctx.lineCap = 'round'; ctx.lineWidth = 30; ctx.strokeStyle = linear(ctx, 0, -60, 0, 0, [[0, COL.base], [1, COL.dark]]); ctx.stroke();
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(255,220,170,0.25)'; ctx.filter = 'blur(3px)'; ctx.beginPath(); ctx.moveTo(62, -24); ctx.bezierCurveTo(146, -18, 142 + tw * 6, -44, 124 + tw * 14, -66); ctx.stroke(); ctx.filter = 'none';
  for (let k = 0; k < 4; k++) { const u = 0.3 + k * 0.18, q = 1 - u; const x = q ** 3 * tp[0][0] + 3 * q * q * u * tp[1][0] + 3 * q * u * u * tp[2][0] + u ** 3 * tp[3][0], y = q ** 3 * tp[0][1] + 3 * q * q * u * tp[1][1] + 3 * q * u * u * tp[2][1] + u ** 3 * tp[3][1];
    ctx.save(); ctx.filter = 'blur(2px)'; ellP(ctx, x, y, 7, 15, k * 0.3 + 0.4); ctx.fillStyle = COL.stripe + '0.6)'; ctx.fill(); ctx.restore(); }
  ctx.restore();
  ctx.save(); ctx.translate(0, -stretch * 10);
  // haunches
  for (const s of [-1, 1]) part(ctx, () => { ctx.beginPath(); ctx.ellipse(s * 62, -62, 64, 62, s * 0.2, 0, TAU); }, s * 62, -66, 64, 20 + s, { n: 160, dir: () => Math.PI / 2 + s * 0.6,
    stripes: g => { for (let k = 0; k < 3; k++) stripe(g, [s * (100 - k * 6), -100 + k * 26], [s * (76 - k * 4), -96 + k * 26], [s * (58 - k * 4), -84 + k * 28], 8, 0.5); } });
  // torso and chest
  const T = () => { ctx.beginPath(); ctx.moveTo(-66, -6); ctx.bezierCurveTo(-84, -96, -62, -196, 0, -206); ctx.bezierCurveTo(62, -196, 84, -96, 66, -6); ctx.closePath(); };
  part(ctx, T, -4, -110, 100, 31, { n: 320, dir: x => Math.PI / 2 + x * 0.004,
    stripes: g => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) stripe(g, [s * 84, -50 - i * 34], [s * 58, -58 - i * 34], [s * 44, -44 - i * 34], 9, 0.45);
      g.save(); g.filter = 'blur(10px)'; ellP(g, 0, -110, 34, 76); g.fillStyle = 'rgba(252,234,204,0.95)'; g.fill(); g.restore(); } });
  // the chest ruff: lighter tufts
  ctx.save(); const r = rng(77); for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 60, y = -180 + r() * 40; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (r() - 0.5) * 6, y + 6, x + (r() - 0.5) * 10, y + 12 + r() * 6); ctx.strokeStyle = `rgba(255,246,230,${0.35 + r() * 0.3})`; ctx.lineWidth = 1.3; ctx.stroke(); } ctx.restore();
  // front legs and paws
  for (const s of [-1, 1]) { const lift = stretch * 26 * (s > 0 ? 1 : 0);
    const xa = s > 0 ? 12 : -46, xb = s > 0 ? 46 : -12;
    part(ctx, () => { ctx.beginPath(); ctx.moveTo(s * 10, -140); ctx.bezierCurveTo(s * 18, -96, s * 12, -50, s * 14, -14 - lift); ctx.quadraticCurveTo(s * 29, -6 - lift, s * 44, -14 - lift); ctx.bezierCurveTo(s * 48, -60, s * 54, -104, s * 50, -146); ctx.quadraticCurveTo(s * 30, -156, s * 10, -140); ctx.closePath(); }, s * 30, -80, 40, 40 + s,
      { cyl: [xa, xb], n: 90, dir: () => Math.PI / 2 + s * 0.08, edge: 3, fur: { len: 7, a: 0.18 } });
    ctx.save(); ellP(ctx, s * 29, -8 - lift, 19, 11); ctx.fillStyle = radial(ctx, s * 26, -12 - lift, 20, [[0, '#fff4e2'], [1, '#d8b088']]); ctx.fill();
    for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(s * 29 + k * 6, -14 - lift); ctx.lineTo(s * 29 + k * 6, -3 - lift); ctx.strokeStyle = 'rgba(120,70,40,0.35)'; ctx.lineWidth = 1.2; ctx.stroke(); } ctx.restore(); }
  // neck shadow under the head
  ctx.save(); ctx.filter = 'blur(10px)'; ellP(ctx, 0, -196, 60, 16); ctx.fillStyle = 'rgba(60,24,6,0.35)'; ctx.fill(); ctx.restore();
  // head
  const tilt = (o.tilt ?? 0) + Math.sin(t * 0.9) * 0.025 + talk * 0.02 * Math.sin(t * 7); ctx.translate(0, -258 - yawn * 6); ctx.rotate(tilt); ctx.scale(0.92, 0.92);
  head(ctx, t, o, talk, yawn, 101);
  if (o.prop === 'badge') { ctx.restore(); ctx.save(); ctx.translate(0, -175); ctx.beginPath(); ctx.roundRect(-54, -13, 108, 26, 8); ctx.fillStyle = linear(ctx, 0, -13, 0, 13, [[0, '#3a62e0'], [1, '#1c3aa0']]); ctx.fill();
    ctx.font = '700 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('TURNO NOCHE', 0, 1); }
  ctx.restore(); }

function sleeping(ctx, t, o) { const br = 1 + Math.sin(t * 1.6) * 0.025; contact(ctx, 175, 18);
  ctx.save(); ctx.translate(0, -4); ctx.scale(1, br);
  // the curled body
  const B = () => { ctx.beginPath(); ctx.ellipse(10, -60, 152, 62, 0, 0, TAU); };
  part(ctx, B, 10, -64, 150, 55, { n: 520, dir: x => Math.PI * 0.95 + x * 0.002, fur: { len: 11, a: 0.2 },
    stripes: g => { for (let k = -4; k <= 4; k++) stripe(g, [k * 32 + 4, -122], [k * 34 + 16, -86], [k * 32 + 2, -40], 12, 0.42); g.save(); g.filter = 'blur(12px)'; ellP(g, 10, -22, 120, 18); g.fillStyle = 'rgba(70,30,8,0.35)'; g.fill(); g.restore(); } });
  // the tail wrapped round the front
  ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(150, -40); ctx.bezierCurveTo(176, 6, 40, 16, -112, -6); ctx.lineWidth = 26; ctx.strokeStyle = linear(ctx, 0, -20, 0, 14, [[0, COL.base], [1, COL.dark]]); ctx.stroke();
  for (let k = 0; k < 5; k++) { ctx.save(); ctx.filter = 'blur(2px)'; ellP(ctx, 120 - k * 52, 2 - k * 1.5, 7, 12, 0.2); ctx.fillStyle = COL.stripe + '0.55)'; ctx.fill(); ctx.restore(); }
  ctx.beginPath(); ctx.moveTo(150, -46); ctx.bezierCurveTo(172, -4, 40, 6, -110, -14); ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,224,180,0.3)'; ctx.filter = 'blur(3px)'; ctx.stroke(); ctx.filter = 'none';
  // the tucked head (left), eyes shut (or one eye peeking)
  ctx.save(); ctx.translate(-96, -76); ctx.rotate(-0.18); ctx.scale(0.78, 0.78);
  const oneEye = o.oneEye ? clamp(o.oneEye) : 0;
  head(ctx, t, { ...o, lid: 1 }, 0, 0, 202);
  // repaint the eyes: closed lines, one opening
  for (const sx of [-1, 1]) { ctx.save(); ellP(ctx, sx * 31, -6, 22, 16); ctx.fillStyle = radial(ctx, sx * 31, -8, 24, [[0, '#e8a868'], [1, COL.base]]); ctx.fill(); ctx.restore();
    eye(ctx, sx * 31, -6, sx, sx > 0 ? oneEye * 0.55 : 0, t); }
  ctx.restore(); ctx.restore();
  for (let k = 0; k < 3; k++) { const u = (t * 0.45 + k / 3) % 1; ctx.save(); ctx.globalAlpha *= (1 - u) * 0.85; ctx.font = `700 ${24 + k * 8}px sans-serif`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 6; ctx.fillText('z', -120 + u * 60 + k * 10, -170 - u * 90); ctx.restore(); } }

export function drawCat(ctx, t, o = {}, talk = 0) { const s = o.s ?? 1; ctx.save(); ctx.scale(s * (o.flip ? -1 : 1), s);
  if ((o.state ?? 'sit') === 'sleep') sleeping(ctx, t, o); else sitting(ctx, t, o, talk);
  ctx.restore(); }
