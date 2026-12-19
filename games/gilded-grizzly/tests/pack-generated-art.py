from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
out=Path(__file__).resolve().parents[1]/'dist'/'assets'
symbols,button,lodge=map(Path,sys.argv[1:])
def cut(source,regions,names,raster):
    source=Image.open(source).convert('RGBA')
    for n,r in zip(names,regions):
        box=source.crop(r)
        a=np.asarray(box).copy()
        alpha=a[:,:,3]
        lbl,_=ndimage.label(alpha>216)
        sizes=np.bincount(lbl.ravel())
        keep=sizes>max(175, int(raw_threshold(n)))
        keep[0]=False
        core=ndimage.binary_fill_holes(keep[lbl])
        outline=ndimage.binary_dilation(core,iterations=6 if raster=='symbols' else 9)
        if raster=='symbols':
            edge=np.clip((alpha.astype(float)-142)/(244-142),0,1)
            a[:,:,3]=(255*edge*outline).round().astype(np.uint8)
        else:
            a[:,:,3]=np.where(outline,alpha,0)
        box=Image.fromarray(a,'RGBA')
        bbox=box.getbbox()
        if bbox is None: raise ValueError(n+' mask is empty')
        box=box.crop(bbox)
        box.thumbnail((370,350) if raster=='symbols' else (550,550),Image.Resampling.LANCZOS)
        canvas=Image.new('RGBA',(box.width+8,box.height+8));canvas.alpha_composite(box,(4,4))
        quality=94 if raster=='symbols' else 92
        canvas.save(out/(n+'.webp'),format='WEBP',quality=quality,method=6)
def raw_threshold(n):
    return 420 if n not in {'spark','paw'} else 180
def around(rects,p):
    return [(max(0,x-p),max(0,y-p),min(1536,w+p),min(1024,h+p)) for x,y,w,h in rects]
cut(symbols,around([
(77,14,357,285),(449,17,718,286),(818,13,1081,284),(1191,15,1454,281),
(101,299,333,512),(471,303,702,503),(833,301,1064,510),(1202,301,1441,507),
(95,528,328,756),(464,523,680,755),(782,549,1118,707),(1205,523,1445,751),
(91,781,323,1007),(453,781,697,1009),(845,774,1052,999),(1251,772,1401,1005)
],9),['br','po','bl','pa','brc','poc','blc','pac','comb','cone','fish','berry','paw','pot','spark','drop'],'symbols')
cut(button,around([
(33,10,462,468),(547,15,989,466),(1084,45,1498,466),(31,509,447,1001),
(579,488,888,1010),(993,654,1514,987)
],13),['button-idle','button-point','button-loss','button-wary','button-climb','button-honey'],'button')
im=Image.open(lodge).convert('RGB');im.thumbnail((1600,1000),Image.Resampling.LANCZOS);im.save(out/'lodge.webp',quality=88,method=6)
