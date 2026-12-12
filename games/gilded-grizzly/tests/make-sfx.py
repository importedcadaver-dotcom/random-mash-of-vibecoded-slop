"""Make the original Gilded Lodge sound effects. Requires numpy and ffmpeg."""
from pathlib import Path
import numpy as np
import tempfile, wave, subprocess
R=44100
OUT=Path(__file__).resolve().parents[1]/'dist'/'assets'/'sfx'
OUT.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(4821)
tau=2*np.pi
def time(d): return np.arange(round(d*R))/R
def env(t,a=.006,d=.22): return np.minimum(1,t/a)*np.exp(-t/d)
def pan(x,p=0): return np.column_stack([x*np.sqrt((1-p)*.5),x*np.sqrt((1+p)*.5)])
def bell(f,d=.38,amp=.4,bright=.17):
 t=time(d)
 return amp*env(t,.004,d*.33)*(np.sin(tau*f*t)+bright*np.sin(tau*f*2.006*t)*np.exp(-t/.16)+bright*.44*np.sin(tau*f*3.709*t)*np.exp(-t/.056))
def body(f,d=.42,amp=.4):
 t=time(d)
 return amp*env(t,.017,d*.44)*(np.sin(tau*f*t)+.31*np.sin(tau*f*2*t)+.13*np.sin(tau*f*3.002*t))
def click(d=.11,amp=.2,b=440):
 t=time(d)
 n=rng.normal(0,1,len(t));n=(n-np.roll(n,1))*.5
 return amp*env(t,.0015,.012)*(.55*n+.85*np.sin(tau*b*t)*np.exp(-t/.019)+.48*np.sin(tau*b*.44*t))
def mix(d,parts,echo=0):
 a=np.zeros((round(d*R),2))
 for at,x,p in parts:
  i=round(at*R);w=min(len(x),len(a)-i)
  if w>0:a[i:i+w]+=pan(x[:w],p)
 if echo:
  shift=round(.069*R); a[shift:]+=echo*a[:-shift,::-1]
 edge=round(.015*R);a[-edge:]*=np.linspace(1,0,edge)[:,None]
 pk=np.max(np.abs(a))
 return a*(.79/max(.79,pk))
def pitch(n):return 440*2**((n-69)/12)
def notes(seq,step,amp,d=.37):return [(i*step,bell(pitch(n),d,amp),(-1)**i*.17) for i,n in enumerate(seq)]
def write(name,a):
 with tempfile.TemporaryDirectory() as tmp:
  w=Path(tmp)/'s.wav'
  with wave.open(str(w),'wb') as f:
   f.setnchannels(2);f.setsampwidth(2);f.setframerate(R);f.writeframes((a*32767).astype('<i2').tobytes())
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(w),'-codec:a','libmp3lame','-q:a','4',str(OUT/(name+'.mp3'))],check=True)
def cue(name,d,parts,echo=0):write(name,mix(d,parts,echo))
cue('select',.19,[(0,click(.10,.13,570),.08),(.018,bell(585,.16,.09),0)])
cue('start',.42,[(0,click(.13,.38,230),-.09),(0,body(110,.34,.25),0),(.072,bell(330,.29,.17),.14)],.05)
parts=[]
for i in range(34):
 at=i*.054
 parts.append((at,click(.09,.068*(1-.45*i/34),435+(i%4)*53),(-1)**i*.31))
t=time(1.98)
parts.append((0,.102*env(t,.10,.82)*(np.sin(tau*61*t+.4*np.sin(tau*8*t))+.23*np.sin(tau*125*t)),0))
cue('reel',2,parts,.11)
cue('stop',.22,[(0,click(.12,.55,410),0),(.011,body(163,.16,.14),.09),(.029,bell(590,.18,.064),-.14)],.045)
cue('count',.14,[(0,click(.08,.08,570),0),(.014,bell(947,.10,.055),0)])
cue('loss',.5,[(0,click(.17,.26,140),0),(.055,body(100,.33,.15),0)])
cue('net-down',.47,[(0,bell(392,.24,.18),-.09),(.12,bell(329.63,.31,.13),.10)],.07)
cue('climb',.23,notes([77,81],.071,.12,.15),.08)
cue('win',1.13,notes([72,76,79,84],.109,.27,.50)+[(.32,body(130.81,.65,.19),0)],.17)
cue('scatter',1.33,notes([60,67,73,79,81,85],.117,.22,.55)+[(.55,body(174.61,.68,.14),0)],.15)
cue('extend',1.07,notes([74,77,81,86,89],.087,.29,.48)+[(.34,body(146.83,.60,.16),0)],.12)
cue('big',2.17,notes([60,67,72,76,79,84,88,91],.134,.24,.65)+[(.15,body(130.81,1.4,.25),0),(.94,body(261.63,.85,.18),0),(.94,bell(659.25,.8,.13),.25),(.94,bell(783.99,.75,.13),-.25)],.19)
cue('grand',3.84,notes([60,67,72,79,84,88,91],.15,.23,.65)+notes([72,76,79,84,86,88,91,96],.18,.18,.72)+[(0,body(65.41,1.5,.39),0),(1.1,body(130.81,1.6,.32),0),(1.55,bell(523.25,1.6,.29),-.2),(1.55,bell(659.25,1.7,.25),.21),(1.55,bell(783.99,1.6,.23),.07),(1.55,bell(1046.5,1.6,.25),0)],.20)
cue('bonus-end',1.73,notes([67,72,76,72,79,84],.16,.24,.56)+[(.39,body(130.81,1.12,.22),0)],.15)
cue('feed',.68,[(0,click(.08,.12,420),0),(.07,body(220,.24,.16),0),(.16,bell(783.99,.42,.23),.13),(.29,bell(1046.5,.31,.12),-.12)],.15)
print('Generated',len(list(OUT.glob('*.mp3'))),'original cabinet effects')
