"""Export three original-image-referenced animation atlases into floor-aligned raster frames."""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage
import sys
out=Path(__file__).resolve().parents[1]/'dist'/'assets'
groups=[
 [('walk0',330),('walk1',330),('walk2',330),('blink',468),('snuffle',460),('drowse',335)],
 [('water',476),('milk',476),('meat',476),('carry',425),('bed',305),('vapor',476)],
 [('playhide',472),('playpeek',472),('playtoy',470),('toyroll',489),('lickpaw',470),('clearpaw',470)]
]
for path,spec in zip(sys.argv[1:],groups,strict=True):
 im=Image.open(path).convert('RGBA')
 assert im.size==(1536,1024),im.size
 for i,(name,height) in enumerate(spec):
  x,y=i%3*512,i//3*512
  top=473 if spec is groups[0] and i>=3 else y
  a=np.array(im.crop((x,top,x+512,y+512)))
  alpha=a[:,:,3];labels,_=ndimage.label(alpha>207)
  sizes=np.bincount(labels.ravel());sizes[0]=0
  assert sizes.max()>20000,name
  core=ndimage.binary_fill_holes(sizes[labels]>(450 if name=='toyroll' else max(500,sizes.max()*.095)))
  mask=ndimage.binary_dilation(core,iterations=11 if name!='vapor' else 22)
  a[:,:,3]=np.where(mask & (alpha>13),alpha,0)
  sprite=Image.fromarray(a,'RGBA');sprite=sprite.crop(sprite.getbbox())
  ratio=min(height/sprite.height,486/sprite.width)
  sprite=sprite.resize((round(sprite.width*ratio),round(sprite.height*ratio)),Image.Resampling.LANCZOS)
  canvas=Image.new('RGBA',(500,500))
  canvas.alpha_composite(sprite,((500-sprite.width)//2,490-sprite.height))
  canvas.save(out/f'button-{name}.webp',quality=92,method=5)
