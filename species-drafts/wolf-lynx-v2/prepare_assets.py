"""Non-generative asset packaging: extract isolated ImageGen sprites and convert formats.
No synthetic poses or art is fabricated. Background alpha outside the actual connected
sprite is removed so hidden RGB/low-alpha halos never become rectangles in the PWA.
"""
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import label, find_objects, binary_dilation
import shutil
import sys
ROOT=Path(__file__).parent
ART=ROOT/'art-sources'
R=Image.Resampling.LANCZOS

def split_sprites(file,nrows,ncols):
    im=np.asarray(Image.open(file).convert('RGBA'))
    alpha=im[:,:,3]
    high=180 if file.stem=="wolf-bodies" else 100
    matte=135 if file.stem=="wolf-bodies" else 80
    lab,_=label(alpha>high)
    comps=[]
    for i,sl in enumerate(find_objects(lab),1):
        if sl is None:continue
        area=int(np.sum(lab[sl]==i))
        if area>4000:
            comps.append((i,sl,area))
    assert len(comps)==nrows*ncols,(file,len(comps),[(i,s,a) for i,s,a in comps])
    comps=sorted(comps,key=lambda p:(p[1][0].start+p[1][0].stop)/2)
    result=[]
    for row in range(nrows):
        cells=sorted(comps[row*ncols:(row+1)*ncols],key=lambda p:(p[1][1].start+p[1][1].stop)/2)
        for i,sl,_ in cells:
            y,x=sl
            pad=4
            x0=max(x.start-pad,0);x1=min(x.stop+pad,im.shape[1])
            y0=max(y.start-pad,0);y1=min(y.stop+pad,im.shape[0])
            region=im[y0:y1,x0:x1,:].copy()
            mask=binary_dilation(lab[y0:y1,x0:x1]==i,iterations=pad)
            # Normalize matte from generation: alpha <= 80 background, >= 250 solid.
            a=np.clip((region[:,:,3].astype(float)-matte)/(250-matte)*255,0,255).astype(np.uint8)
            a[~mask]=0
            region[:,:,3]=a
            region[a==0,:3]=0
            sprite=Image.fromarray(region,'RGBA')
            box=sprite.getchannel('A').getbbox()
            assert box is not None
            result.append(sprite.crop(box))
    return result

def place(sprite,w,h,maxw,maxh,anchor=None):
    k=min(maxw/sprite.width,maxh/sprite.height)
    sprite=sprite.resize((round(sprite.width*k),round(sprite.height*k)),R)
    # Zero tiny resampling residues in fully transparent background.
    arr=np.array(sprite)
    arr[arr[:,:,3]<=3]=0
    sprite=Image.fromarray(arr,'RGBA')
    out=Image.new('RGBA',(w,h),(0,0,0,0))
    x=(w-sprite.width)//2
    y=(h-sprite.height)//2 if anchor is None else anchor-sprite.height
    out.alpha_composite(sprite,(x,y))
    return out

def save(img,path):
    path.parent.mkdir(parents=True,exist_ok=True)
    img.save(path,'WEBP',lossless=True,quality=100,method=6,exact=True)

def art_file(stem):
    for suffix in (".png",".webp"):
        p=ART/(stem+suffix)
        if p.exists():return p
    return ART/(stem+".png")

def portraits(kind):
    dest=ROOT/'species'/kind/'images'
    cells=split_sprites(art_file(kind+"-portraits"),3,4)
    for row,stage in enumerate(('juvenile','adult','senior')):
        for col,(sex,suffix) in enumerate((('m',''),('w',''),('m','-albino'),('w','-albino'))):
            save(place(cells[row*4+col],192,192,184,184,188),dest/f'{sex}-{stage}{suffix}.webp')
    shutil.copyfile(dest/'m-adult.webp',dest/'wiki.webp')

def habitat(kind):
    im=Image.open(art_file(kind+"-habitat")).convert('RGBA')
    assert abs(im.width/im.height-1.5)<.025,im.size
    im=im.resize((960,640),R)
    # Existing alpha is real (including foliage edges); remove tiny residues,
    # preserve strong foreground alpha, zero hidden RGB of transparent pixels.
    arr=np.array(im)
    arr[arr[:,:,3]<=5]=0
    result=Image.fromarray(arr,'RGBA')
    save(result,ROOT/'species'/kind/'images'/'habitat.webp')
    print(kind,'habitat bbox',result.getchannel('A').point(lambda p:255 if p>128 else 0).getbbox())

def masters(kind):
    sprites=split_sprites(art_file(kind+"-bodies"),2,3)
    # Each body receives an identical 4:3 master frame. Define body size as a
    # percentage of adult neutral stand length within this frame. Make the
    # corresponding normal/albino silhouettes match their paired target widths.
    for index,sprite in enumerate(sprites):
        coat='-albino' if index>=3 else ''
        variant=('m-adult','w-adult','juvenile')[index%3]
        coeff=(1,.90,.63)[index%3]
        master=place(sprite,576,432,round(532*coeff),round(384*coeff),408)
        save(master,ROOT/'species-drafts'/kind/'masters'/(variant+coat+'.webp'))
        stand=master.resize((96,72),R)
        save(stand,ROOT/'species-drafts'/kind/'masters'/(variant+coat+'-stand.webp'))
        if index==0:
            save(stand,ROOT/'species'/kind/'images'/'pose-0.webp')
        print(kind, variant+coat, 'visible-size',stand.getchannel('A').point(lambda p:255 if p>128 else 0).getbbox())

if __name__=='__main__':
    for kind in ('wolf','lynx'):
        for name,func in (('portraits',portraits),('habitat',habitat),('bodies',masters)):
            if art_file(kind+"-"+name).exists() and (len(sys.argv)==1 or name in sys.argv):
                func(kind)
