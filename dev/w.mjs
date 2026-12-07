// node dev/w.mjs <which> <out.png> [night]
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'fs';
GlobalFonts.registerFromPath(new URL('../../engine/fonts/Nunito-Black.ttf', import.meta.url).pathname, 'Nunito');
import * as M from '../m3d.mjs';
import * as D from '../dl3d.mjs';
const [which = 'park', out = '/tmp/w.png', tm = 'night'] = process.argv.slice(2); const N = tm === 'night';
const cv = createCanvas(1920, 1080), ctx = cv.getContext('2d'); const t0 = Date.now();
const g = ctx.createLinearGradient(0, 0, 0, 640); const sk = N ? ['#050a1e', '#3a2a5a'] : ['#3f7ccc', '#e6ecf0']; g.addColorStop(0, sk[0]); g.addColorStop(1, sk[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
const env = { ...M.ENV[N ? 'night' : 'day'], fogD: [300, 4000], fogMax: 0.5, ...(N ? { sky: [0.3, 0.34, 0.55], sunCol: [0.35, 0.4, 0.62] } : {}) };
if (which === 'park') { const L = D.lot({ night: N }); const P = D.park({ night: N }); env.lights = P.lights; const cam = M.camera(D.PARK_CAM);
  M.render(ctx, cam, [...L.solids, ...D.ship(-120, 760, { len: 260 })], { env, ground: L.ground, shadowBlur: 1.5 });
  M.render(ctx, cam, P.solids, { env, ground: P.plate, shadowBlur: 1.5 }); for (const [x, y, z, r, c, a] of P.glows) M.glowAt(ctx, cam, [x, y, z], r, c, a); }
if (which === 'lot') { const L = D.lot({ night: N, tape: true }); const cam = M.camera(D.LOT_CAM); M.render(ctx, cam, L.solids, { env, ground: L.ground, shadowBlur: 1.5 }); }
if (which === 'oresund') { const O = D.oresund(); const cam = M.camera(D.ORESUND_CAM); env.fogD = [800, 9000]; M.render(ctx, cam, O.solids, { env, ground: O.ground, shadowBlur: 1.5 }); }
console.log('ms', Date.now() - t0);
fs.writeFileSync(out, cv.toBuffer('image/png'));
