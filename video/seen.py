# python3 seen.py <lang> <out.jpg> <w> <cols> <t> <t> ... : the cut with its words at some seconds
import os,sys
from PIL import Image
F=os.environ['WORK']+'/film/out/'; lang,out,w,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); T=[float(x) for x in sys.argv[5:]]; h=w*9//16; rows=(len(T)+cols-1)//cols
im=Image.new('RGB',(cols*(w+6),rows*(h+6)),(30,30,30))
for k,t in enumerate(T):
    i=round(t*30); a=Image.open(f'{F}cut_{lang}/{i:05d}.jpg').convert('RGBA'); b=Image.open(f'{F}words_{lang}/{i:05d}.png').convert('RGBA'); a.alpha_composite(b); im.paste(a.convert('RGB').resize((w,h),Image.LANCZOS),((k%cols)*(w+6),(k//cols)*(h+6)))
im.save(out,quality=88)
