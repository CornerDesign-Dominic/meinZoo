"""Decode, validate, crop and package generated RGBA art sheets into runtime WebP assets.
No newly painted content is produced by this script.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
import json, sys

ROOT=Path(__file__).parent
P=ROOT
S=ROOT/'sources'

def openrgba(p): return Image.open(p).convert("RGBA")
def extraction(img, threshold=96, min_ratio=.8, extra=5):
    arr=np.array(img); A=arr[:,:,3]
    labels,n=ndimage.label(A>threshold)
    counts=np.bincount(labels.flatten()); counts[0]=0
    maxi=int(counts.argmax())
    if not maxi or counts[maxi]<200:
        raise ValueError(f'No usable foreground in {img.size}')
    mask=labels==maxi
    others=counts.sum()-counts[maxi]
    if others>counts[maxi]*(1/min_ratio-1): raise ValueError('multiple main forms in crop')
    # Preserve outline antialias and organic hairs within 5 source pixels,
    # discard disconnected background specks or invisible hidden RGB.
    keep=ndimage.binary_dilation(mask,iterations=extra)
    arr[:,:,3]=np.where(keep, np.where(A<6,0,A),0)
    arr[arr[:,:,3]==0,:3]=0
    out=Image.fromarray(arr)
    return out.crop(out.getbbox())

def resample(img,box=(192,192), target=(178,178), baseline=None):
    f=min(target[0]/img.width,target[1]/img.height)
    art=img.resize((round(img.width*f),round(img.height*f)),Image.Resampling.LANCZOS)
    canvas=Image.new("RGBA",box)
    x=round((box[0]-art.width)/2)
    y=round((box[1]-art.height)/2) if baseline is None else baseline-art.height
    canvas.alpha_composite(art,(x,y))
    return canvas

def lossless(img,path):
    path.parent.mkdir(parents=True,exist_ok=True)
    img.save(path,format='WEBP',lossless=True,method=6,exact=True)

def grid(img,cols,rows,margin=False):
    for r in range(rows):
        for c in range(cols):
            x0=round(c*img.width/cols);x1=round((c+1)*img.width/cols)
            y0=round(r*img.height/rows);y1=round((r+1)*img.height/rows)
            yield (r,c,img.crop((x0,y0,x1,y1)))
def portraits(sheet,kind):
    img=openrgba(sheet)
    out=P/'species'/kind/'images'
    components={}
    stages=['juvenile','adult','senior']
    # Use connected-component extents, not a naive grid crop, because a
    # large stag's crown sometimes extends slightly into the preceding tile.
    alpha=np.array(img.getchannel('A')); lab,n=ndimage.label(alpha>96)
    counts=np.bincount(lab.flatten());counts[0]=0
    extents=ndimage.find_objects(lab); main=np.where(counts>450)[0]
    if len(main)!=12:raise ValueError(f'not exactly 12 main portrait components: {len(main)}')
    boxes=[]
    for cid in main:
        yy,xx=extents[int(cid)-1];boxes.append((xx.start,yy.start,xx.stop,yy.stop))
    boxes.sort(key=lambda b:(b[1]+b[3])/2)
    for r in range(3):
        row=sorted(boxes[r*4:r*4+4],key=lambda b:(b[0]+b[2])/2)
        for c,(x0,y0,x1,y1) in enumerate(row):
            if x0<=1 or y0<=1 or x1>=img.width-1 or y1>=img.height-1:
                raise ValueError(f'portrait {r},{c} touches source edge')
            cell=img.crop((max(0,x0-5),max(0,y0-5),min(img.width,x1+5),min(img.height,y1+5)))
            cut=extraction(cell)
            name=('m' if c%2==0 else 'w')+'-'+stages[r]+('-albino' if c>=2 else '')
            art=resample(cut,(192,192),(182,182))
            lossless(art,out/(name+'.webp'))
            components[name]=[cut.width,cut.height]
    lossless(openrgba(out/'m-adult.webp'),out/'wiki.webp')
    return components

def habitat(sheet,kind):
    # Keep whole scene to preserve original glass alignment, no independent
    # deformation of geometry. Source already 3:2.
    img=openrgba(sheet)
    arr=np.array(img); A=arr[:,:,3]
    labels,n=ndimage.label(A>96)
    counts=np.bincount(labels.flatten()); counts[0]=0
    mask=labels==int(counts.argmax())
    # Do not discard legitimate isolated leaves: keep all real opaque components near the scene.
    keep=ndimage.binary_dilation(mask,iterations=10)
    arr[:,:,3]=np.where(keep,np.where(A<4,0,A),0)
    arr[arr[:,:,3]==0,:3]=0
    art=Image.fromarray(arr).resize((960,640),Image.Resampling.LANCZOS)
    lossless(art,P/'species'/kind/'images'/'habitat.webp')
    b=art.getchannel("A").point(lambda x:255 if x>=128 else 0).getbbox()
    return b
def bodies(sheet,kind):
    img=openrgba(sheet)
    # Proportion of bodies stays encoded in common sizing target, no repeated CSS scaling.
    components={}
    poses=['m-adult','w-adult','juvenile']
    # Select dimensions based on natural stance with front/rear visible.
    targets=[(84,58),(80,56),(54,42)] if kind=="beaver" else [(84,65),(72,50),(50,37)]
    for r,c,cell in grid(img,3,2):
        cut=extraction(cell)
        name=poses[c]+('-albino' if r else '')
        tw,th=targets[c]
        master=resample(cut,(576,432),(tw*6,th*6),414)
        stand=master.resize((96,72),Image.Resampling.LANCZOS)
        dest=P/'species-drafts'/kind/'body-sprites'
        lossless(master,dest/'master'/(name+'.webp'))
        lossless(stand,dest/'stand'/(name+'.webp'))
        components[name]=[cut.width,cut.height]
    lossless(openrgba(P/'species-drafts'/kind/'body-sprites'/'stand'/'m-adult.webp'),P/'species'/kind/'images'/'pose-0.webp')
    return components

if __name__=="__main__":
    op,source,kind=sys.argv[1:]
    print(json.dumps(globals()[op](Path(source),kind)))
