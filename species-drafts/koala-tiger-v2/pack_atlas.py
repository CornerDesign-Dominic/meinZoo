"""Pack a generated 4×10 sprite source into the exact game atlas geometry using
a shared scale for all 40 frames. Reject wrong grid, missing/merged silhouettes.
Source artwork is not drawn or fabricated by the exporter."""
from PIL import Image
from pathlib import Path
import tempfile, subprocess, re, sys, json, statistics, math
source=Path(sys.argv[1]); target=Path(sys.argv[2])
im=Image.open(source); assert im.mode=='RGBA',(source,im.mode); w,h=im.size
desc=subprocess.check_output(['magick',str(source),'-alpha','extract','-threshold','50%','-define','connected-components:verbose=true','-connected-components','8','null:'],text=True)
objects=[tuple(int(m[i]) for i in [1,2,3,4,5,6]) for line in desc.splitlines() if (m:=re.search(r'^\s*(\d+): (\d+)x(\d+)\+(\d+)\+(\d+) [\d.,-]+ (\d+) srgb\(255,255,255\)',line))]
largest=sorted(objects,key=lambda it:it[-1],reverse=True)[:40]
assert len(largest)==40 and min(it[-1] for it in largest)>w*h/1000,(source,'not 40 independent components')
positions={}
for idx,ww,hh,x,y,size in largest:
    cx=x+ww/2;cy=y+hh/2
    cell=(int(cy/h*10),int(cx/w*4));assert cell not in positions,(source,'duplicate grid cell',cell)
    positions[cell]=(idx,x,y,ww,hh)
# A single scale keeps the apparent anatomy consistent between every pose;
# side-facing silhouettes get narrower in frontal view rather than stretching.
scale=min(92/max(ww+6 for idx,ww,hh,x,y,size in largest),68/max(hh+6 for idx,ww,hh,x,y,size in largest))
if len(sys.argv)>3: scale=min(float(sys.argv[3]),scale)
target.parent.mkdir(parents=True,exist_ok=True)
report={'source':source.name,'scale':scale,'cells':{}}
with tempfile.TemporaryDirectory() as td:
    temp=Path(td); tiles=[]
    for (r,c),(idx,l,t,ww,hh) in sorted(positions.items()):
        x,y=max(0,l-3),max(0,t-3);x2,y2=min(w,l+ww+3),min(h,t+hh+3)
        crop=f'{x2-x}x{y2-y}+{x}+{y}'; name=temp/f'{r*4+c:02}.png'
        rw=max(1,round((x2-x)*scale));rh=max(1,round((y2-y)*scale))
        subprocess.run(['magick',str(source),'(',str(source),'-alpha','extract','-threshold','50%','-define',f'connected-components:keep={idx}','-define','connected-components:mean-color=true','-connected-components','8','-morphology','Dilate','Disk:3','-alpha','copy',')','-compose','DstIn','-composite','-compose','Over','-crop',crop,'+repage','-resize',f'{rw}x{rh}!','-background','none','-gravity','south','-extent','96x72','PNG32:'+str(name)],check=True)
        im=Image.open(name); box=im.getchannel('A').point(lambda x:255 if x>128 else 0).getbbox()
        assert box and box[0]>=0 and box[1]>=0 and box[2]<=96 and box[3]<=72
        report['cells'][str(r*4+c)]={'bbox':list(box),'sourceBbox':[l,t,ww,hh],'component':idx}; tiles.append(str(name))
    subprocess.run(['magick','montage',*tiles,'-background','none','-tile','4x10','-geometry','96x72+0+0','-define','webp:lossless=true',str(target)],check=True)
target.with_suffix('.json').write_text(json.dumps(report,indent=2))
print(f'{target}: scale {scale:.4f}, 40 component frames verified')
