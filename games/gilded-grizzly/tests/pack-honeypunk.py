"""Crop the generated symbol and hardware plates without stretching any sprite."""
from PIL import Image
from pathlib import Path
import numpy as np
from scipy import ndimage
import sys
out=Path(__file__).resolve().parents[1]/'dist/assets'
sheets=[(4,2,['br','po','bl','pa','brc','poc','blc','pac']),
        (3,2,['comb','cone','fish','berry','paw','pot']),
        (2,2,['wild','clover','supercomb','supersalmon']),
        (2,2,['honeypunk/award','honeypunk/tubes','honeypunk/gauge','honeypunk/trophy'])]
def cut(img,name):
    a=np.asarray(img.convert('RGBA')).copy()
    aa=a[:,:,3]
    objects,num=ndimage.label(aa>190)
    size=np.bincount(objects.ravel());size[0]=0
    core=ndimage.binary_fill_holes(size[objects]>max(350,size.max()*(.01 if name=='paw' else .025)))
    a[:,:,3]=np.where(ndimage.binary_dilation(core,iterations=6)&(aa>17),aa,0)
    img=Image.fromarray(a,'RGBA')
    assert img.getbbox(),name
    img=img.crop(img.getbbox())
    side=570 if '/' in name else 373
    img.thumbnail((side,side),Image.Resampling.LANCZOS)
    dest=out/(name+'.webp')
    dest.parent.mkdir(exist_ok=True)
    img.save(dest,quality=92,method=5)
for path,(cols,rows,names) in zip(sys.argv[1:5],sheets,strict=True):
    im=Image.open(path).convert('RGBA')
    for j,name in enumerate(names):
        x,y=j%cols,j//cols
        l,r=round(x*im.width/cols),round((x+1)*im.width/cols)
        t,b=round(y*im.height/rows),round((y+1)*im.height/rows)
        cut(im.crop((l+2,t+2,r-2,b-2)),name)
if len(sys.argv)>5:
    cut(Image.open(sys.argv[5]),'paw')
