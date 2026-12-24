"""Contact sheet: python3 tools/sheet.py shots/forge out.jpg [cols] [from] [to] [width]"""
import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 2; a = int(sys.argv[4]) if len(sys.argv) > 4 else 0; b = int(sys.argv[5]) if len(sys.argv) > 5 else 99; w = int(sys.argv[6]) if len(sys.argv) > 6 else 800
fs = sorted(glob.glob(os.path.join(d, '*.png')))[a:b]; ims = [Image.open(f).convert('RGB') for f in fs]; h = [int(i.height * w / i.width) for i in ims]; H = max(h); rows = -(-len(ims) // cols)
S = Image.new('RGB', (cols * w, rows * H)); D = ImageDraw.Draw(S)
for k, i in enumerate(ims): x, y = k % cols * w, k // cols * H; S.paste(i.resize((w, h[k])), (x, y)); D.text((x + w // 2 - 40, y + 2), os.path.basename(fs[k]), fill='white')
S.save(out, quality=86); print(out, S.size, len(ims))
