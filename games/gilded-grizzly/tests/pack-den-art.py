"""Crop Buttons Hollow's generated environment, props and two guest cutouts."""
from pathlib import Path
from PIL import Image
from scipy import ndimage
import numpy as np
import sys
d=Path(__file__).resolve().parents[1]/'dist/assets/den'
d.mkdir(parents=True,exist_ok=True)
hab=Image.open(sys.argv[1]).convert('RGB')
hab.thumbnail((1080,1080));hab.save(d/'hollow.webp',quality=90,method=5)
def cut(im,name,side):
 a=np.array(im.convert('RGBA'));alpha=a[:,:,3]
 lbl,_=ndimage.label(alpha>196)
 sizes=np.bincount(lbl.ravel());sizes[0]=0
 core=ndimage.binary_fill_holes(lbl==np.argmax(sizes))
 a[:,:,3]=np.where(ndimage.binary_dilation(core,iterations=7)&(alpha>14),alpha,0)
 cutout=Image.fromarray(a,'RGBA');cutout=cutout.crop(cutout.getbbox());cutout.thumbnail((side,side),Image.Resampling.LANCZOS)
 cutout.save(d/(name+'.webp'),quality=92,method=5)
sheet=Image.open(sys.argv[2])
props=['vape','jar','water','milk','cone','bed','salmon','stone']
for i,name in enumerate(props):
 x,y=i%4,i//4;w=sheet.width//4;h=sheet.height//2
 cut(sheet.crop((x*w+4,y*h+4,(x+1)*w-4,(y+1)*h-4)),name,315)
guests=Image.open(sys.argv[3])
for i,name in enumerate(['guest-cub','guest-adult']):
 w=guests.width//2
 cut(guests.crop((i*w+1,1,(i+1)*w-1,guests.height-1)),name,535)
