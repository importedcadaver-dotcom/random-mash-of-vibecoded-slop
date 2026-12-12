"""Build web layers from the generated Cedar Cabinet material sheets."""
from pathlib import Path
from PIL import Image
from scipy import ndimage
import numpy as np
import sys
from subprocess import run

dest=Path(__file__).resolve().parents[1]/'dist'/'assets'/'hardware'
dest.mkdir(parents=True,exist_ok=True)
run(['magick',sys.argv[1],'-strip','-resize','1450x965>','-quality','87',str(dest/'button-habitat.webp')],check=True)
hardware=Image.open(sys.argv[2]).convert('RGBA')
regions={
 'corner':(12,32,510,518),
 'crest':(462,143,1035,432),
 'spin':(1029,10,1526,514),
 'paw':(30,556,499,994),
 'honey':(510,531,942,1006),
 'sprigs':(933,610,1532,954),
}
for name,box in regions.items():
 rgba=np.asarray(hardware.crop(box)).copy()
 alpha=rgba[:,:,3]; labels,_=ndimage.label(alpha>194);sizes=np.bincount(labels.ravel());sizes[0]=0
 core=ndimage.binary_fill_holes(labels==np.argmax(sizes))
 rgba[:,:,3]=np.where(ndimage.binary_dilation(core,iterations=5)&(alpha>12),alpha,0)
 d=Image.fromarray(rgba,'RGBA');d=d.crop(d.getbbox())
 d.thumbnail((470,470),Image.Resampling.LANCZOS)
 d.save(dest/(name+'.webp'),quality=92,method=5)
atlas=Image.open(sys.argv[3]).convert('RGB')
for i,name in enumerate(('brown','polar','black','panda','honey','forest')):
 W,H=atlas.size;x=i%3*(W//3);y=i//3*(H//2)
 d=atlas.crop((x+6,y+6,x+(W//3)-6,y+(H//2)-6))
 d.thumbnail((450,450),Image.Resampling.LANCZOS)
 d.save(dest/('plate-'+name+'.webp'),quality=86,method=5)
