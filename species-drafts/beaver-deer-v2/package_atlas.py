"""Pack generated 4×10 sprite sheets into fixed WebP runtime atlases.
No frame art is reconstructed. Fail rather than filling a missing tile.
"""
from pathlib import Path
from package_art import *
from PIL import ImageDraw
from collections import Counter
import hashlib

def atlas_file(kind,name,base):
    coat='albino-' if 'albino' in name else ''
    family='' if name.startswith('m-') else kind+'-w-' if name.startswith('w-') else kind+'-cub-'
    return base/f'{family}{coat}animation.webp'

def extract_frames(sheet):
    src=openrgba(sheet); items=[]
    alpha=np.array(src.getchannel('A'))
    labels,n=ndimage.label(alpha>96)
    counts=np.bincount(labels.flatten()); counts[0]=0
    main=np.where(counts>450)[0]
    if len(main)!=40:
        # Some ImageGen sheets retain a low-alpha matte. Re-detect only
        # truly solid art, then clear the low-alpha matte without painting
        # any new content. Require all forty intact foreground objects.
        labels,n=ndimage.label(alpha>128)
        counts=np.bincount(labels.flatten()); counts[0]=0
        main=np.where(counts>450)[0]
        if len(main)!=40:raise ValueError(f'not exactly forty main components: {len(main)}')
        arr=np.array(src)
        aa=arr[:,:,3].astype(float)
        arr[:,:,3]=np.where(aa<200,np.maximum(0,(aa-112)*200/88),aa).astype(np.uint8)
        arr[arr[:,:,3]==0,:3]=0
        src=Image.fromarray(arr)
    objects=ndimage.find_objects(labels)
    rows=[]
    for cid in main:
        yy,xx=objects[int(cid)-1]
        rows.append((xx.start,yy.start,xx.stop,yy.stop))
    rows.sort(key=lambda b:(b[1]+b[3])/2)
    for r in range(10):
        row=sorted(rows[r*4:r*4+4],key=lambda b:(b[0]+b[2])/2)
        for c,(x0,y0,x1,y1) in enumerate(row):
            cx=(x0+x1)/2;cy=(y0+y1)/2
            if abs(cx/src.width*4-c-.5)>.54 or abs(cy/src.height*10-r-.5)>.68:
                raise ValueError(f'grid position {r},{c} violates independent tile grouping')
            if x0<=1 or y0<=1 or x1>=src.width-1 or y1>=src.height-1:
                raise ValueError(f'frame {r*4+c} touches outer image edge')
            crop=src.crop((max(0,x0-4),max(0,y0-4),min(src.width,x1+4),min(src.height,y1+4)))
            cut=extraction(crop,min_ratio=.72,extra=3)
            items.append(cut)
    assert len(items)==40
    return items

def pack(kind,name,sheet):
    items=extract_frames(sheet)
    stand=openrgba(P/'species-drafts'/kind/'body-sprites'/'stand'/(name+'.webp'))
    bbox=stand.getchannel('A').point(lambda x:255 if x>=128 else 0).getbbox()
    targetwidth=bbox[2]-bbox[0];targetheight=bbox[3]-bbox[1]
    refw=float(np.median([i.width for i in items[:4]])); refh=float(np.median([i.height for i in items[:4]]))
    # One shared size reference per variant (adult sex vs juvenile); only
    # directional perspective is normalized when the generator zooms in.
    scale=min(targetwidth/refw,targetheight/refh)
    if kind=="deer" and name=="m-adult-albino": scale*=1.04  # equalize measured normal/albino lateral silhouette
    # Pose row 1-5: consistent body-height band per direction. No separate
    # per-frame stretching. Crouch/sleep retain their natural lower body height.
    scales=[]
    maxH=min(65,round(max(refh*scale*1.20,targetheight)))
    for r in range(10):
        row=items[r*4:r*4+4]
        if r in [1,2,3,4,8,9]:
            rs=min(scale,maxH/max(i.height for i in row),92/max(i.width for i in row))
        else:
            rs=min(scale,92/max(i.width for i in row),65/max(i.height for i in row))
        scales.append(rs)
    atlas=Image.new('RGBA',(384,720))
    report=[]
    for n,im in enumerate(items):
        r,c=divmod(n,4)
        f=scales[r]
        art=im.resize((round(im.width*f),round(im.height*f)),Image.Resampling.LANCZOS)
        # Align actual visible paws/tail to one baseline (69 +/- 1 px).
        alpha=np.array(art.getchannel('A'))
        y,x=np.where(alpha>=128)
        anchorY=int(y.max())+1
        anchorX=(int(x.min())+int(x.max())+1)/2
        cell=Image.new('RGBA',(96,72))
        cell.alpha_composite(art,(round(48-anchorX),69-anchorY))
        arr=np.array(cell)
        # Keep natural antialias close to actual body; remove distant low-alpha haze.
        opaque=arr[:,:,3]>=128
        keep=ndimage.binary_dilation(opaque,iterations=2)
        arr[:,:,3]=np.where(keep,arr[:,:,3],0)
        arr[arr[:,:,3]==0,:3]=0
        cell=Image.fromarray(arr)
        atlas.alpha_composite(cell,(c*96,r*72))
        yy,xx=np.where(np.array(cell.getchannel('A'))>=128)
        report.append({'bodyPixels':int(len(xx)),'bounds':[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())],'sha256':hashlib.sha256(cell.tobytes()).hexdigest()})
    dest=atlas_file(kind,name,P/'species'/kind/'images')
    lossless(atlas,dest)
    print(json.dumps({'kind':kind,'name':name,'file':str(dest),'target':[targetwidth,targetheight],'scale':scale,'scales':scales,'frames':report},ensure_ascii=False))
if __name__=='__main__':
    kind,name,src=sys.argv[1:]
    pack(kind,name,src)
