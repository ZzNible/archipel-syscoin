# checks a finished film: python3 check.py film.mp4 <prefix of the sheets> [cuts, comma separated seconds]
# measures: size, length, black or frozen pictures, jumps that are not cuts, loudness; draws contact sheets, two pictures per second, as seen on a phone (400 px wide)
import sys, subprocess, json, re, os, numpy as np
from PIL import Image, ImageDraw
f, pre = sys.argv[1], sys.argv[2]; cuts = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else []
P = json.loads(subprocess.run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',f],capture_output=True,text=True).stdout)
v = [s for s in P['streams'] if s['codec_type']=='video'][0]; a = [s for s in P['streams'] if s['codec_type']=='audio'][0]
print(f"{os.path.basename(f)}: {int(P['format']['size'])/1e6:.2f} MB, {v['width']}x{v['height']} {v['codec_name']} {v.get('profile')} {v['pix_fmt']} {v['r_frame_rate']}, {v['nb_frames']} pictures, {float(P['format']['duration']):.2f} s, sound {a['codec_name']} {a['sample_rate']} Hz {a['channels']} ch")
w, h = 160, 90; raw = subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={w}:{h}:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
X = np.frombuffer(raw,np.uint8).reshape(-1,h,w,3).astype(np.float32); d = np.abs(np.diff(X,axis=0)).mean((1,2,3)); m = X.mean((1,2,3)); fps = 30
print('darkest picture', round(float(m.min()),1), 'at', round(int(m.argmin())/fps,2), 's; brightest', round(float(m.max()),1), 'at', round(int(m.argmax())/fps,2))
still = [i for i in range(len(d)) if d[i] < 0.02]; runs = []
for i in still:
    if runs and i == runs[-1][1]+1: runs[-1][1] = i
    else: runs.append([i,i])
print('still for more than 0.2 s:', [(round(x/fps,2), round((y+1)/fps,2)) for x,y in runs if y-x >= 6] or 'none')
med = np.array([np.median(d[max(0,i-6):i+7]) for i in range(len(d))]); J = [i+1 for i in range(len(d)) if d[i] > max(5, med[i]*4)]
print('jumps:', [round(i/fps,2) for i in J]); print('  not a planned cut:', [round(i/fps,2) for i in J if not any(abs(i/fps-c) < 0.05 for c in cuts)] or 'none'); print('  planned cuts not seen:', [c for c in cuts if not any(abs(i/fps-c) < 0.05 for i in J)] or 'none')
L = subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; S = L[L.rfind('Summary'):]
print('loudness', re.search(r'I:\s+(-?[\d.]+)',S).group(1), 'LUFS, range', re.search(r'LRA:\s+(-?[\d.]+)',S).group(1), ', true peak', re.search(r'Peak:\s+(-?[\d.]+)',S).group(1), 'dB')
n = 0; cols, rows = 5, 5; W, H = 400, 225
raw = subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'select=not(mod(n\\,15)),scale={W}:{H}:flags=area','-vsync','0','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout; Y = np.frombuffer(raw,np.uint8).reshape(-1,H,W,3)
for k in range(0,len(Y),cols*rows):
    s = Image.new('RGB',(cols*(W+4),rows*(H+4)),'white'); D = ImageDraw.Draw(s)
    for i,p in enumerate(Y[k:k+cols*rows]): x,y=(i%cols)*(W+4),(i//cols)*(H+4); s.paste(Image.fromarray(p),(x,y)); D.rectangle((x,y,x+38,y+13),fill='black'); D.text((x+3,y+1),f'{(k+i)/2:.1f}',fill='white')
    n += 1; s.save(f'{pre}{n}.jpg',quality=90)
print(n,'sheets', pre+'1.jpg ...')
