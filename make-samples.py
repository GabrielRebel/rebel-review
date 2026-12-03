from PIL import Image,ImageDraw,ImageFont,ImageFilter
import math,random,subprocess,concurrent.futures
W,H=540,960
def font(size):
 return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',size)
def generate(i,style,title,sub):
 random.seed(i); im=Image.new('RGB',(W,H)); pix=im.load()
 theme={'night':((9,14,28),(43,122,184),(225,56,106)),'signal':((17,10,29),(151,85,181),(222,118,68)),'gold':((29,15,21),(225,125,69),(251,206,109))}[style]
 base,halo,high=theme
 for y in range(H):
  for x in range(W):
   r=((x-W*.52)/W)**2+((y-H*.43)/H)**2
   a=math.exp(-r*16)*.74;b=math.exp(-(((x-W*.76)/W)**2+((y-H*.63)/H)**2)*35)*.33
   noise=random.randrange(12)-6
   pix[x,y]=tuple(max(0,min(255,int(base[k]+halo[k]*a+high[k]*b+noise))) for k in range(3))
 d=ImageDraw.Draw(im);cx=270;horizon=520
 for k in range(160):
  x=random.randrange(W);y=random.randrange(100,horizon);z=random.randrange(1,3)
  d.ellipse((x,y,x+z,y+z),fill=tuple(int(a*.55) for a in halo))
 if style=='night':
  for side in (-1,1):
   for k in range(18):
    x=cx+side*(25+k*15);top=random.randrange(330,510);wid=random.randrange(6,27)
    d.rectangle((x,top,x+wid,horizon+25), fill=(8,13,24))
    for yy in range(top+8,horizon,12):
     if random.random()>.43:d.rectangle((x+2,yy,x+4,yy+3),fill=random.choice([halo,high]))
  d.polygon([(cx-14,horizon),(cx+14,horizon),(W,H),(0,H)],fill=(15,22,38))
  for offset in (-32,-11,11,32):
   d.line((cx+offset*.18,horizon,cx+offset*7,H),fill=halo if offset<0 else high,width=3)
  for dy in range(55):
   y=horizon+dy*dy//7
   if y<H:d.line((cx-dy*4,y,cx+dy*4,y),fill=(34,46,66),width=1)
  d.rounded_rectangle((171,614,374,688),radius=23,fill=(9,13,22),outline=(76,96,128),width=2)
  d.polygon([(195,619),(210,588),(330,588),(351,619)], fill=(16,23,43),outline=halo)
  d.rounded_rectangle((181,644,231,652),radius=3,fill=(252,78,98))
  d.rounded_rectangle((314,644,364,652),radius=3,fill=(252,78,98))
  d.line((238,650,307,650),fill=(99,42,77),width=2)
 elif style=='signal':
  for rad in range(192,35,-23):
   d.ellipse((cx-rad,548-rad,cx+rad,548+rad),outline=halo,width=1)
  for k in range(23):
   x=random.randrange(75,460);y=random.randrange(360,716)
   d.line((x,y,x+random.randrange(7,40),y),fill=high,width=1)
  d.line((192,560,236,560,248,497,270,618,293,518,305,560,353,560),fill=(255,207,223),width=5)
  d.line((270,320,270,340),fill=high,width=2)
 else:
  d.ellipse((129,380,411,662),fill=(254,168,91))
  for y in range(475,662,11):
   radius=math.sqrt(max(0,141**2-(y-521)**2))
   d.line((270-radius,y,270+radius,y),fill=(152,62,61),width=2)
  for k,col in enumerate([(100,48,62),(62,32,50),(27,19,33)]):
   sy=590+k*55
   d.polygon([(0,sy),(92,sy-53),(160,sy+4),(240,sy-42),(335,sy+10),(430,sy-33),(540,sy-64),(540,H),(0,H)],fill=col)
 d=ImageDraw.Draw(im)
 d.line((77,214,463,214),fill=halo,width=1)
 d.text((270,192),'R E B E L   S T U D I O   /   D E M O',font=font(12),anchor='mm',fill=(228,231,222))
 d.text((271,279),title,font=font(55 if len(title)<11 else 48),anchor='mm',fill=(239,239,231),stroke_width=1,stroke_fill=(18,18,23))
 d.text((270,324),sub,font=font(13),anchor='mm',fill=(227,229,217))
 d.line((77,350,463,350), fill=halo,width=1)
 dest=f'dist/media/{i}'
 im.save(dest+'.jpg',quality=89)
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i',dest+'.jpg','-vf',"zoompan=z='1+0.033*(1-cos(on/120*2*PI))':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=120:s=540x960:fps=24,format=yuv420p",'-threads','2','-c:v','libx264','-preset','fast','-crf','23','-movflags','+faststart',dest+'.mp4'],check=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 list(pool.map(lambda args:generate(*args),[(1,'night','NIGHT DRIVE','01 / COLOR PASS'),(2,'signal','SIGNAL LOST','02 / MOTION STUDY'),(3,'gold','GOLDEN HOUR','03 / FIRST ASSEMBLY'),(4,'night','NIGHT DRIVE','01 / ALTERNATE CUT')]))
