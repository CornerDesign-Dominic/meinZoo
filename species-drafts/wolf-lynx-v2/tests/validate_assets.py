"""Strict local acceptance of format/alpha, no visual quality claims."""
from pathlib import Path
from PIL import Image
import numpy as np
from itertools import product
import argparse
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--complete',action='store_true')
args=parser.parse_args()
counts={}
for kind in ('wolf','lynx'):
    dest=ROOT/'species'/kind/'images'
    masters=ROOT/'species-drafts'/kind/'masters'
    names={f'{sex}-{stage}{coat}.webp':(192,192) for sex,stage,coat in product(('m','w'),('juvenile','adult','senior'),('','-albino'))}
    names.update({'habitat.webp':(960,640),'wiki.webp':(192,192),'pose-0.webp':(96,72)})
    atlasnames={(variant+'-' if variant else '')+('albino-' if a else '')+'animation.webp':(384,720) for variant,a in product(('',kind+'-w',kind+'-cub'),(False,True))}
    if args.complete: names.update(atlasnames)
    elif any((dest/name).exists() for name in atlasnames): print(kind,'partial atlas exports omitted; not complete')
    count=0
    for name,size in names.items():
        p=dest/name
        im=Image.open(p)
        assert im.format=='WEBP' and im.mode=='RGBA' and im.size==size,(p,im.mode,im.size)
        a=np.array(im.getchannel('A'))
        assert a.min()==0 and a.max()==255,(p,'transparency')
        # Four transparent corners, not a rectangular field around a sprite.
        assert all(a[y,x]==0 for y,x in ((0,0),(0,size[0]-1),(size[1]-1,0),(size[1]-1,size[0]-1))),(p,'nontransparent corner')
        if size==(384,720):
            for i in range(40):
                y,x=divmod(i,4)
                cell=a[y*72:(y+1)*72,x*96:(x+1)*96]
                assert np.sum(cell>128)>90,(p,'blank or tiny cell',i)
                assert np.max(cell[0,:])<10 and np.max(cell[-1,:])<10 and np.max(cell[:,0])<10 and np.max(cell[:,-1])<10,(p,'cell edge',i)
        count+=1
    for variant,coat in product(('m-adult','w-adult','juvenile'),('','-albino')):
        for suffix,size in (('',(576,432)),('-stand',(96,72))):
            p=masters/(variant+coat+suffix+'.webp')
            im=Image.open(p);a=np.array(im.getchannel('A'))
            assert im.mode=='RGBA' and im.format=='WEBP' and im.size==size and a.min()==0 and a.max()==255,(p,im.mode,im.size,a.min(),a.max())
            assert all(a[y,x]==0 for y,x in ((0,0),(0,size[0]-1),(size[1]-1,0),(size[1]-1,size[0]-1))),(p,'nontransparent corner')
            count+=1
    counts[kind]=count
    for variant in ('m-adult','w-adult','juvenile'):
        shapes=[]
        for coat in ('','-albino'):
            im=Image.open(masters/(variant+coat+'-stand.webp'))
            x0,y0,x1,y1=im.getchannel('A').point(lambda p:255 if p>128 else 0).getbbox()
            shapes.append((x1-x0,y1-y0,y1))
        assert abs(shapes[0][0]-shapes[1][0])<10 and abs(shapes[0][2]-shapes[1][2])<=1,(kind,variant,shapes)
        print(kind,variant,'normal/albino dimensions / footanchor:',shapes)
    print(kind,'PASS:',count,'files (format/alpha/size); not a visual or PWA acceptance')
print(counts)
