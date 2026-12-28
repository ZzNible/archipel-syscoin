# python3 phone.py <a.wav> [<b.wav>] : how loud each moment is on good speakers and on a phone (nothing under 350 Hz), before and after
import subprocess,sys,numpy as np
def load(f,flt=''):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-af',(flt+',' if flt else '')+'aresample=48000','-ac','2','-f','f32le','-'],capture_output=True).stdout; return np.frombuffer(r,np.float32).reshape(-1,2)
K='highpass=f=60:p=1,treble=g=4:f=1500:w=0.7'
def lu(x,a,b): y=x[int(a*48000):int(b*48000)]; return -0.691+10*np.log10((y**2).mean(0).sum()+1e-12)
M=[('opening',0,2.6),('pearl note',2.0,2.4),('mission',5,9),('hammer',19,19.4),('before it',18.4,18.95),('red 1',27,27.35),('red 2',27.5,27.85),('red 3',28,28.35),('silence 1',29.35,29.9),('heart',30,30.6),('silence 2',34.1,34.95),('lock',35,35.4),('rise',39.55,39.95),('comet',40,40.4),('orchestra',40,44),('end',46,49)]
F=sys.argv[1:]; A=[(load(f,K),load(f,'highpass=f=350,highpass=f=350,'+K)) for f in F]
print('%-12s'%'', *['%7s %7s'%('full','phone') for _ in F])
for n,a,b in M: print('%-12s'%n, *['%7.1f %7.1f'%(lu(x,a,b),lu(y,a,b)) for x,y in A])
