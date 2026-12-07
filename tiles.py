import sys, glob, os, re
from PIL import Image, ImageDraw
pre = sys.argv[1]; per = int(sys.argv[2]) if len(sys.argv) > 2 else 9
fs = sorted(glob.glob('out/still_*.png'), key=lambda f: float(re.findall(r'still_([\d.]+)\.png', f)[0]))
for k in range(0, len(fs), per):
    ch = fs[k:k + per]; ims = [Image.open(f).convert('RGB') for f in ch]
    w, h = 640, 360; cols = 3; rows = (len(ims) + cols - 1) // cols
    S = Image.new('RGB', (cols * w, rows * (h + 22)), 'white'); d = ImageDraw.Draw(S)
    for i, (f, im) in enumerate(zip(ch, ims)):
        x, y = (i % cols) * w, (i // cols) * (h + 22); S.paste(im.resize((w, h)), (x, y + 22)); d.text((x + 6, y + 4), os.path.basename(f), fill='black')
    S.save(f'out/{pre}{k // per + 1}.jpg', quality=85); print(f'out/{pre}{k // per + 1}.jpg')
