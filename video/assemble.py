# puts the shots one after the other: python3 assemble.py <edit.json> <outdir> [suffix of the shot folders, for instance _p]
# edit.json: { fps, shots: [{ id, sec, in, x (seconds of dissolve with the previous shot), from (folder, if not the id) }] }
import sys, os, json, glob
from PIL import Image
E = json.load(open(sys.argv[1])); out = sys.argv[2]; suf = sys.argv[3] if len(sys.argv) > 3 else ''; fps = E['fps']; HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(out, exist_ok=True)
for f in glob.glob(out + '/*.jpg'): os.remove(f)
def frame(s, i):
    d = f"{HERE}/out/{s.get('from') or s['id']}{suf}"; i += round((s.get('in') or 0) * fps); p = f'{d}/{i:05d}.jpg'
    while not os.path.exists(p) and i > 0: i -= 1; p = f'{d}/{i:05d}.jpg'
    return p if os.path.exists(p) else None
n = 0; miss = []; prev = None
for s in E['shots']:
    N = round(s['sec'] * fps); X = round((s.get('x') or 0) * fps)
    for i in range(N):
        a = frame(s, i); q = f'{out}/{n:05d}.jpg'; n += 1
        if a is None: miss.append(s['id']); Image.new('RGB', (1920, 1080), (30, 40, 70)).save(q); continue
        if i < X and prev is not None:
            b = frame(prev[0], prev[1] + i)
            if b: k = (i + 1) / (X + 1); k = k * k * (3 - 2 * k); A = Image.open(a).convert('RGB'); B = Image.open(b).convert('RGB').resize(A.size); Image.blend(B, A, k).save(q, quality=97, subsampling=0); continue
        os.symlink(a, q)
    prev = (s, N)
print(n, 'pictures', n / fps, 's', 'missing: ' + ', '.join(sorted(set(miss))) if miss else '')
