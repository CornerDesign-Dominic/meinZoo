"""Pack the genuinely generated 40-frame swimming sheets; no generated frame is duplicated."""
from package_atlas import extract_frames
from package_art import *
from pathlib import Path
import hashlib,json
names=['m-adult','w-adult','juvenile','m-adult-albino','w-adult-albino','juvenile-albino']
root=ROOT/'production'
out=root/'swim-candidate'/'species'/'beaver'/'images'
out.mkdir(parents=True,exist_ok=True)
report={}
for name in names:
    frames=extract_frames(S/('swim-'+name+'.png'))
    family='' if name.startswith('m-') else 'beaver-w-' if name.startswith('w-') else 'beaver-cub-'
    coat='albino-' if name.endswith('-albino') else ''
    land=openrgba(root/'species'/'beaver'/'images'/(family+coat+'animation.webp'))
    landW=[]; landH=[]
    for r in range(5):
        boxes=[]
        for c in range(4):
            a=np.array(land.crop((c*96,r*72,c*96+96,r*72+72)).getchannel('A'))
            y,x=np.where(a>=128);boxes.append((int(x.max()-x.min()+1),int(y.max()-y.min()+1)))
        landW.append(np.mean([b[0] for b in boxes]));landH.append(np.mean([b[1] for b in boxes]))
    # Target water-visible silhouette: no tail below the surface; proportions
    # matched to the actual neutral land art. No CSS age multiplier.
    wetW=[v*.80 for v in landW]; wetW[2]=landW[2]*.94;wetW[4]=landW[4]*.94
    atlas=Image.new('RGBA',(384,720));meta=[]; allHashes=set()
    for r in range(10):
        row=frames[r*4:r*4+4]
        if r>=5:
            # ImageGen differed in ordering of dry and submerged forms.
            # Sort the existing distinct poses by decreasing visible height.
            # Reverse this sequence for exit. All frames retained, no copying.
            row=sorted(row,key=lambda im:im.height,reverse=True)
            direction=[0,1,3,2,4][r-5]
        for c,art in enumerate(row):
            if r<5:
                factor=min(wetW[r]/np.median([i.width for i in row]),64/max(i.height for i in row))
            else:
                targetW=landW[direction]*(1-.20*(c/3))
                factor=min(targetW/art.width,(landH[direction]*1.05)/max(i.height for i in row))
            im=art.resize((round(art.width*factor),round(art.height*factor)),Image.Resampling.LANCZOS)
            opa=np.array(im.getchannel('A'))>=128;y,x=np.where(opa)
            cell=Image.new('RGBA',(96,72))
            cell.alpha_composite(im,(round(48-(int(x.min())+int(x.max())+1)/2),69-(int(y.max())+1)))
            arr=np.array(cell);a=arr[:,:,3]
            keep=ndimage.binary_dilation(a>=128,iterations=2)
            arr[:,:,3]=np.where(keep,arr[:,:,3],0);arr[arr[:,:,3]==0,:3]=0
            cell=Image.fromarray(arr);atlas.alpha_composite(cell,(c*96,r*72))
            y,x=np.where(arr[:,:,3]>=128)
            assert len(x)>90 and 1<=x.min()<=x.max()<=94 and 66<=y.max()<=70
            h=hashlib.sha256(cell.tobytes()).hexdigest();allHashes.add(h)
            meta.append({'width':int(x.max()-x.min()+1),'height':int(y.max()-y.min()+1),'area':int(len(x)),'sha':h})
    assert len(allHashes)==40
    dest=out/(family+coat+'swim-animation.webp')
    lossless(atlas,dest)
    report[name]={'file':dest.name,'landWidth':landW,'landHeight':landH,'frames':meta}
    prev=Image.new('RGBA',atlas.size,'#2d8388');prev.alpha_composite(atlas);prev.convert('RGB').save(ROOT/'qa'/('swim-'+name+'-runtime-preview.png'))
(root/'swim-candidate'/'swim-art-qa.json').write_text(json.dumps(report,indent=2))
