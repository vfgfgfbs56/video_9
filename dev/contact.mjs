// node dev/contact.mjs out.jpg a.png b.png ...  (2 columns, half size)
import { createCanvas, loadImage } from '@napi-rs/canvas'; import fs from 'fs';
const [out, ...fs_] = process.argv.slice(2); const W = 960, H = 540, rows = Math.ceil(fs_.length / 2);
const c = createCanvas(W * 2, H * rows), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W * 2, H * rows);
for (let i = 0; i < fs_.length; i++) { const im = await loadImage(fs_[i]); g.drawImage(im, (i % 2) * W, Math.floor(i / 2) * H, W, H); g.fillStyle = '#ff0'; g.font = '28px sans-serif'; g.fillText(fs_[i].split('/').pop(), (i % 2) * W + 10, Math.floor(i / 2) * H + 34); }
fs.writeFileSync(out, c.toBuffer('image/jpeg', 85));
