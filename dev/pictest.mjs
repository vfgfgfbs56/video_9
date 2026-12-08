import { createCanvas } from '@napi-rs/canvas';
import * as PH from '../photos.mjs';
import fs from 'fs';
const keys = (process.argv[2] ? process.argv[2].split(',') : Object.keys(PH));
const W = 520, H = 340, cols = 4, rows = Math.ceil(keys.length / cols);
const c = createCanvas(cols * W, rows * (H + 30)), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
for (const [i, k] of keys.entries()) { const x = (i % cols) * W, y = Math.floor(i / cols) * (H + 30); const t0 = Date.now();
  try { g.save(); g.translate(x + W / 2, y + H / 2); g.beginPath(); g.rect(-W / 2, -H / 2, W, H); g.clip(); PH[k](g, 1, W - 8, H - 8); g.restore(); } catch (e) { g.restore(); console.error(k, e.message); }
  g.fillStyle = '#000'; g.font = '20px sans-serif'; g.fillText(k + ' ' + (Date.now() - t0) + 'ms', x + 6, y + H + 22); console.error(k, Date.now() - t0); }
fs.writeFileSync(process.argv[3] ?? '/tmp/claude-0/s/751160980110/scratchpad/pics.png', c.toBuffer('image/png'));
