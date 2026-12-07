// tex3d.mjs — tileable procedural surface textures for the m3d renderer. Each texture is a luminance detail map centred on
// mid-grey (drawn with 'overlay' over the shaded face colour, so it keeps the lighting and the hue) plus an optional
// colour-variation map (drawn with 'soft-light'). Units: one tile covers `size` metres.
import { createCanvas } from '@napi-rs/canvas';
const N = 512; const CACHE = new Map();
function rng(s) { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** tileable value noise with period P lattice cells */
function vnoise(seed, P) { const r = rng(seed), g = new Float32Array(P * P).map(() => r());
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = s(x - xi), fy = s(y - yi); const at = (i, j) => g[((j % P + P) % P) * P + ((i % P + P) % P)];
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }; }
function fbm(seed, P, oct = 5) { const ns = [...Array(oct)].map((_, i) => vnoise(seed + i * 101, P << i)); return (u, v) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { s += a * ns[i](u * (P << i), v * (P << i)); n += a; a *= 0.5; } return s / n; }; }
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
function make(kind) { const c = createCanvas(N, N), g = c.getContext('2d'); const id = g.createImageData(N, N), D = id.data; const r = rng(kind.length * 977 + 13);
  const f = fbm(kind.length * 31 + 5, 4, 6), f2 = fbm(kind.length * 17 + 9, 2, 3), fine = vnoise(kind.length * 7 + 3, 128);
  const put = (i, L, a = 255) => { D[i] = D[i + 1] = D[i + 2] = clamp(L, 0, 255); D[i + 3] = a; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, i = (y * N + x) * 4; let L = 128;
    if (kind === 'grass') { L = 128 + (f(u, v) - 0.5) * 120 + (fine(x * 0.5, y * 0.5) - 0.5) * 70 + (r() - 0.5) * 50; }
    else if (kind === 'concrete') { L = 128 + (f(u, v) - 0.5) * 70 + (r() - 0.5) * 26 + (f2(u, v) - 0.5) * 50; if (x % 256 < 2 || y % 256 < 2) L -= 40; }
    else if (kind === 'paving') { const cx = x % 128, cy = (y + (Math.floor(x / 128) % 2) * 64) % 128; L = 140 + (f(u, v) - 0.5) * 60 + (r() - 0.5) * 30; if (cx < 3 || cy < 3) L = 70 + (r() - 0.5) * 20; }
    else if (kind === 'asphalt') { L = 120 + (f(u, v) - 0.5) * 50 + (r() - 0.5) * 70 + (r() < 0.02 ? 50 : 0); }
    else if (kind === 'granite') { L = 128 + (f(u, v) - 0.5) * 50 + (r() - 0.5) * 90 + (r() < 0.04 ? -60 : 0) + (r() < 0.03 ? 50 : 0); }
    else if (kind === 'stone') { L = 132 + (f(u, v) - 0.5) * 60 + (r() - 0.5) * 30; if (y % 128 < 2) L -= 35; if ((x + (Math.floor(y / 128) % 2) * 128) % 256 < 2) L -= 30; }
    else if (kind === 'plaster') { L = 132 + (f(u, v) - 0.5) * 60 + (f2(u, v) - 0.5) * 60 + (r() - 0.5) * 14; }
    else if (kind === 'earth') { L = 128 + (f(u, v) - 0.5) * 110 + (r() - 0.5) * 60; }
    else if (kind === 'salt') { L = 150 + (f(u, v) - 0.5) * 40 + (r() - 0.5) * 30; }
    else if (kind === 'metal') { L = 128 + (fine(x * 0.1, y * 2) - 0.5) * 40 + (r() - 0.5) * 16; }
    else if (kind === 'water') { L = 128 + (Math.sin(y * 0.35 + f(u, v) * 18) * 0.5) * 70 + (fine(x * 0.2, y * 1.2) - 0.5) * 50; }
    else if (kind === 'roof') { L = 128 + (f(u, v) - 0.5) * 60 + ((y % 32) < 3 ? -40 : 0) + (r() - 0.5) * 20; }
    else if (kind === 'rock') { L = 128 + (f(u, v) - 0.5) * 150 + (r() - 0.5) * 40; }
    put(i, L); }
  g.putImageData(id, 0, 0);
  if (kind === 'grass') { g.globalAlpha = 0.5; g.lineCap = 'round'; for (let k = 0; k < 3500; k++) { const x = r() * N, y = r() * N, h = 3 + r() * 6; g.strokeStyle = r() < 0.5 ? '#e6e6e6' : '#303030'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - h); g.stroke(); } }
  return c; }
/** large-scale colour variation (patches) — mid-grey centred */
function patches(kind) { const c = createCanvas(256, 256), g = c.getContext('2d'); const id = g.createImageData(256, 256), D = id.data; const f = fbm(kind.length * 53 + 1, 2, 4);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4; const L = 128 + (f(x / 256, y / 256) - 0.5) * 170; D[i] = D[i + 1] = D[i + 2] = clamp(L, 0, 255); D[i + 3] = 255; }
  g.putImageData(id, 0, 0); return c; }
export function texOf(kind) { if (!CACHE.has(kind)) CACHE.set(kind, make(kind)); return CACHE.get(kind); }
export function patchOf(kind) { const k = '_p' + kind; if (!CACHE.has(k)) CACHE.set(k, patches(kind)); return CACHE.get(k); }
/** default tile size (m) and strength per kind */
export const TEXDEF = { grass: [3, 0.75, 40], concrete: [6, 0.55, 30], paving: [2.4, 0.6, 20], asphalt: [3, 0.6, 30], granite: [2, 0.6, 12], stone: [4, 0.5, 20],
  plaster: [5, 0.5, 20], earth: [3, 0.7, 30], salt: [4, 0.45, 40], metal: [2, 0.4, 10], water: [6, 0.5, 60], roof: [3, 0.5, 15], rock: [6, 0.75, 40] };
