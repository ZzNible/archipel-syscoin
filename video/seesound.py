# a picture of the sound: wave, loudness, notes (chroma) over time, with the seconds. python3 seesound.py in.wav out.png [from] [to]
import sys, numpy as np, wave
from PIL import Image, ImageDraw
w=wave.open(sys.argv[1]); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).reshape(-1,2).astype(np.float32)/32768; a=float(sys.argv[3]) if len(sys.argv)>3 else 0; b=float(sys.argv[4]) if len(sys.argv)>4 else len(x)/sr; x=x[int(a*sr):int(b*sr)]; m=x.mean(1)
W=2000; H1=150; H2=170; H3=420; im=Image.new('RGB',(W+60,H1+H2+H3+40),(12,16,30)); d=ImageDraw.Draw(im); L=len(m)
for i in range(W):
    s=m[i*L//W:(i+1)*L//W]; 
    if len(s): d.line((60+i,H1/2-s.max()*H1/2,60+i,H1/2-s.min()*H1/2),fill=(90,170,255))
n=int(0.1*sr); rms=[20*np.log10(max(1e-6,np.sqrt((x[k:k+n]**2).mean()))) for k in range(0,len(x)-n,n//2)]
pts=[(60+i*W/len(rms), H1+H2-(max(-60,r)+60)/60*H2) for i,r in enumerate(rms)]; d.line(pts,fill=(255,190,80),width=2)
for db in (-10,-20,-30,-40): y=H1+H2-(db+60)/60*H2; d.line((60,y,W+60,y),fill=(40,48,70)); d.text((20,y-6),str(db),fill=(150,160,190))
N=16384; hop=max(1,L//W); lo,hi=36,100; F=np.fft.rfftfreq(N,1/sr); col=np.zeros((hi-lo,W)); win=np.hanning(N)
for i in range(W):
    c=i*L//W; s=np.zeros(N); p=m[max(0,c-N//2):c+N//2]; s[:len(p)]=p; S=np.abs(np.fft.rfft(s*win))
    for k in range(lo,hi): f=440*2**((k-69)/12); q=(F>f*0.975)&(F<f*1.025); col[k-lo,i]=S[q].max() if q.any() else 0
c=np.clip((20*np.log10(col+1e-4)+10)/52,0,1); g=Image.fromarray((np.stack([c**0.7*255,c*220,c**2*200],2)[::-1]).astype(np.uint8)).resize((W,H3),Image.NEAREST); im.paste(g,(60,H1+H2+10))
names='C C# D D# E F F# G G# A A# B'.split()
for k in range(lo,hi):
    if k%12 in (2,9): y=H1+H2+10+H3-(k-lo+0.5)/(hi-lo)*H3; d.text((8,y-6),names[k%12]+str(k//12-1),fill=(170,180,210))
for t in np.arange(np.ceil(a),b+0.01,1): X=60+(t-a)/(b-a)*W; d.line((X,0,X,H1+H2+H3+14),fill=(60,70,100) if t%2 else (110,120,150)); d.text((X+2,H1+H2+H3+16),str(int(t)),fill='white')
im.save(sys.argv[2])
