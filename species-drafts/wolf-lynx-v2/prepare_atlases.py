"""Pack only genuine ImageGen frames; refuse missing/merged/invalid grids.
Keep high-alpha connected components, remove low-alpha matte residues, retain
a single sprite scale across the 40 poses, align grounded pose bottom at y=68.
No extra poses created, duplicated, interpolated, or invented."""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import label,find_objects,binary_dilation
from prepare_assets import save, place, art_file
import argparse, sys
ROOT=Path(__file__).parent
ART=ROOT/'art-sources'
R=Image.Resampling.LANCZOS
def extract(file):
    arr=np.array(Image.open(file).convert('RGBA')); a=arr[:,:,3]
    lab,_=label(a>170)
    comps=[]
    for i,sl in enumerate(find_objects(lab),1):
        if sl is None:continue
        area=int(np.sum(lab[sl]==i))
        if area>1000: comps.append((i,sl,area))
    assert len(comps)==40,(file.name,len(comps),'expected 40 connected sprites')
    comps.sort(key=lambda c:(c[1][0].start+c[1][0].stop)/2)
    sprites=[]
    for row in range(10):
        cs=sorted(comps[row*4:(row+1)*4],key=lambda c:(c[1][1].start+c[1][1].stop)/2)
        for col,(i,sl,_) in enumerate(cs):
            y,x=sl
            cx=(x.start+x.stop)/2/arr.shape[1];cy=(y.start+y.stop)/2/arr.shape[0]
            assert abs(cx*4-(col+.5))<.32,(file.name,row,col,'not an equally spaced 4-col sheet',cx)
            assert abs(cy*10-(row+.5))<.43,(file.name,row,col,'not an equally spaced 10-row sheet',cy)
            pad=4; x0=max(x.start-pad,0);x1=min(x.stop+pad,arr.shape[1]);y0=max(y.start-pad,0);y1=min(y.stop+pad,arr.shape[0])
            region=arr[y0:y1,x0:x1,:].copy()
            mask=binary_dilation(lab[y0:y1,x0:x1]==i,iterations=pad)
            # Remove translucent ImageGen matte, but keep edge antialiasing.
            alpha=np.clip((region[:,:,3].astype(float)-115)/(250-115)*255,0,255).astype(np.uint8)
            alpha[~mask]=0;region[:,:,3]=alpha;region[alpha==0,:3]=0
            sprite=Image.fromarray(region,'RGBA'); box=sprite.getchannel('A').getbbox()
            assert box,sprite.size
            sprites.append(sprite.crop(box))
    return sprites
def name(kind,v):
    return {'m-adult':'animation.webp','m-adult-albino':'albino-animation.webp',
    'w-adult':f'{kind}-w-animation.webp','w-adult-albino':f'{kind}-w-albino-animation.webp',
    'juvenile':f'{kind}-cub-animation.webp','juvenile-albino':f'{kind}-cub-albino-animation.webp'}[v]
def pack(file,kind,v):
    sprites=extract(file)
    master=Image.open(ROOT/'species-drafts'/kind/'masters'/(v+'-stand.webp'))
    box=master.getchannel('A').point(lambda p:255 if p>128 else 0).getbbox()
    targetHeight=box[3]-box[1]
    normal=sprites[20]
    # Avoid independent per-pose stretching and avoid cutting off any cell edge.
    targetWidths={"wolf":{"m-adult":71,"w-adult":64,"juvenile":46},"lynx":{"m-adult":62,"w-adult":56,"juvenile":44}}
    targetWidth=targetWidths[kind][v.removesuffix("-albino")]
    k=min(targetHeight/normal.height,targetWidth/normal.width,92/max(s.width for s in sprites),65/max(s.height for s in sprites))
    atlas=Image.new('RGBA',(384,720),(0,0,0,0))
    for j,sprite in enumerate(sprites):
        s=sprite.resize((round(sprite.width*k),round(sprite.height*k)),R)
        arr=np.array(s);arr[arr[:,:,3]<=3]=0;s=Image.fromarray(arr,'RGBA')
        cell=Image.new('RGBA',(96,72),(0,0,0,0))
        cell.alpha_composite(s,((96-s.width)//2,68-s.height))
        atlas.alpha_composite(cell,(j%4*96,j//4*72))
    dest=ROOT/'species'/kind/'images'/name(kind,v)
    save(atlas,dest)
    print(file.name,'40 isolated frames', 'scale',round(k,3),'actual neutral',round(normal.width*k),round(normal.height*k),'master target height',targetHeight,'->',dest.name)
    if v=='m-adult':
        save(atlas.crop((0,5*72,96,6*72)),ROOT/'species-drafts'/kind/'masters'/'pose-0-atlas-review.webp')
if __name__=='__main__':
    errors=[];completed=[]
    for kind in ('wolf','lynx'):
        for v in ('m-adult','w-adult','juvenile','m-adult-albino','w-adult-albino','juvenile-albino'):
            file=art_file(kind+'-'+v+'-atlas')
            if not file.exists():continue
            if len(sys.argv)>1 and not any(arg in file.name for arg in sys.argv[1:]):continue
            try:pack(file,kind,v);completed.append(file.name)
            except Exception as e: errors.append((file.name,str(e)))
    print('Completed:',completed,'Errors:',errors)
    if errors:sys.exit(1)
