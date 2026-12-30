"""Geometry analysis helper; export/crop/resize is delegated to ImageMagick for production packaging."""
from pathlib import Path
from PIL import Image
import sys, subprocess, re
source=Path(sys.argv[1]); target=Path(sys.argv[2]); mode=sys.argv[3]
target.mkdir(parents=True,exist_ok=True)
im=Image.open(source)
assert im.mode=="RGBA"
w,h=im.size
desc=subprocess.check_output(['magick',str(source),'-alpha','extract','-threshold','50%','-define','connected-components:verbose=true','-connected-components','8','null:'],text=True)
cols,rows,labels=(4,3,["m","w","m","w"]) if mode=="portrait" else (3,2,["m-adult","w-adult","juvenile"])
need=cols*rows
objects=[tuple(int(m[i]) for i in [1,2,3,4,5,6]) for line in desc.splitlines() if (m:=re.search(r'^\s*(\d+): (\d+)x(\d+)\+(\d+)\+(\d+) [\d.,-]+ (\d+) srgb\(255,255,255\)',line))]
largest=sorted(objects,key=lambda it:it[-1],reverse=True)[:need]
assert len(largest)==need and min(it[-1] for it in largest)>w*h/100
cells={}
for idx,ww,hh,x,y,size in largest:
    cx=x+ww/2;cy=y+hh/2
    cell=(int(cy/h*rows),int(cx/w*cols)); assert cell not in cells,(cell,source)
    cells[cell]=(idx,x,y,x+ww,y+hh)
for (r,c),(idx,l,t,rr,b) in sorted(cells.items()):
    x,y=max(0,l-3),max(0,t-3);x2,y2=min(w,rr+3),min(h,b+3)
    name=(labels[c]+'-'+['juvenile','adult','senior'][r]+('-albino' if c>=2 else '')) if mode=="portrait" else labels[c]+('-albino' if r else '')
    crop=f'{x2-x}x{y2-y}+{x}+{y}'
    if mode=='portrait': resize='180x180'; extent='192x192'; gravity='center'
    else: resize='552x410';extent='576x432';gravity='south'
    # isolate the single intended connected silhouette, then retain surrounding
    # antialias fringe from original transparent source before normalizing canvas.
    # This prevents a neighboring tail from becoming part of the production master.
    subprocess.run(['magick',str(source),'(',str(source),'-alpha','extract','-threshold','50%','-define',f'connected-components:keep={idx}','-define','connected-components:mean-color=true','-connected-components','8','-morphology','Dilate','Disk:3','-alpha','copy',')','-compose','DstIn','-composite','-compose','Over','-crop',crop,'+repage','-resize',resize,'-background','none','-gravity',gravity,'-extent',extent,'-define','webp:lossless=true',str(target/(name+'.webp'))],check=True)
    print(f'{name}: source bbox {l},{t}–{rr},{b}, {crop}, sil. ID {idx}')
